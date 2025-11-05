// create_richmenu.js
//node create_richmenu.js
//這個腳本只要成功執行過一次，Bot帳號就永久綁定了這個 Rich Menu。
// 除非要更換選單，否則不需要再次執行此步驟。
require('dotenv').config();
const axios = require('axios'); // 導入 axios
const { messagingApi } = require('@line/bot-sdk');
const fs = require('fs');
const accessToken = process.env.LINE_CHANNEL_ACCESS_TOKEN;

// 設置 Bot 的連線資訊 (與 index.js 相同)
const config = {
  channelAccessToken: accessToken,
  channelSecret: process.env.LINE_CHANNEL_SECRET,
};

// 建立 LINE Messaging API Client
const client = new messagingApi.MessagingApiClient(config);

// ----------------------------------------------------
// Rich Menu 設定與結構定義
// ----------------------------------------------------

// 準備好圖片檔案
const IMAGE_FILE_PATH = 'richmenu_image.png';
// 請確認您的圖片是 PNG 或 JPEG
const IMAGE_MIME_TYPE = 'image/png'; 

const richMenuObject = {
  size: {
    width: 2500,
    height: 1686, // 全高範例
  },
  selected: true, // 預設啟用
  name: `Main_6_Functions_API_${Date.now()}`,
  chatBarText: '功能選單', 
  areas: [
    // 區域 1: 查詢角色 (Rich Menu 點擊發送關鍵字)
    {
      bounds: { x: 0, y: 0, width: 833, height: 843 }, 
      action: { type: 'message', text: '查詢人物' },
    },
    // 區域 2: 查詢星球 (Rich Menu 點擊發送關鍵字)
    {
      bounds: { x: 833, y: 0, width: 834, height: 843 }, 
      action: { type: 'message', text: '查詢星球' },
    },
    // 區域 3: 查詢星艦 (Rich Menu 點擊發送關鍵字)
    {
      bounds: { x: 1667, y: 0, width: 833, height: 843 }, 
      action: { type: 'message', text: '查詢星艦' },
    },
    // 區域 4: 未定
    {
      bounds: { x: 0, y: 843, width: 833, height: 843 }, 
      action: { type: 'message', text: '功能開發中' },
    },
    // 區域 5: 未定
    {
      bounds: { x: 833, y: 843, width: 834, height: 843 }, 
      action: { type: 'message', text: '功能開發中' },
    },
    // 區域 6: 登入 (發送關鍵字給 Bot)
    {
      bounds: { x: 1667, y: 843, width: 833, height: 843 }, 
      action: { type: 'message', text: '登入' },
    }
  ],
};

// 取得目前所有的 Rich Menu
async function getRichMenuList() {
    const apiUrl = 'https://api.line.me/v2/bot/richmenu/list';
    const response = await axios.get(apiUrl, {
        headers: {
            'Authorization': `Bearer ${accessToken}`,
        },
    });
    return response.data.richmenus;
}

// 刪除舊的 Rich Menu
async function deleteOldRichMenus(richMenuList) {
    if (richMenuList.length === 0) {
        console.log('--- 0. 沒有找到任何舊 Rich Menu，跳過刪除。');
        return;
    }
    
    console.log(`--- 0. 找到 ${richMenuList.length} 個舊 Rich Menu，開始刪除...`);
    
    for (const menu of richMenuList) {
        const deleteUrl = `https://api.line.me/v2/bot/richmenu/${menu.richMenuId}`;
        try {
            await axios.delete(deleteUrl, {
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                }
            });
            console.log(`✅ 成功刪除舊選單 ID: ${menu.richMenuId}`);
        } catch (error) {
            console.error(`❌ 刪除選單 ID: ${menu.richMenuId} 失敗。`);
            // 忽略失敗，繼續刪除下一個
        }
    }
}

// ===================================================================
// Rich Menu 驗證函式
// ===================================================================

async function validateRichMenuObject(richMenuData) {
    const apiUrl = 'https://api.line.me/v2/bot/richmenu/validate';
    if (!accessToken) {
        console.error("❌ 錯誤: 找不到 LINE_CHANNEL_ACCESS_TOKEN。請檢查 .env 檔案。");
        return false;
    }

    try {
        console.log('--- 1.1 正在向 LINE API 驗證 Rich Menu 結構...');
        await axios.post(apiUrl, richMenuData, {
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json',
            },
        });
        console.log('✅ Rich Menu 結構驗證成功 (200 OK)。');
        return true;

    } catch (error) {
        if (error.response) {
            // LINE API 會在驗證失敗時回傳 400 及錯誤細節
            console.error('❌ Rich Menu 結構驗證失敗 (400 Bad Request)。');
            console.error('API 錯誤訊息:', JSON.stringify(error.response.data, null, 2));
            console.error('--- 請根據以上訊息，修正您的 richMenuObject 結構 ---');
        } else {
            console.error('❌ 驗證時發生網路或未知錯誤:', error.message);
        }
        return false;
    }
}

// ===================================================================
// 建立 Rich Menu
// ===================================================================

async function createRichMenuWithAxios(richMenuData) {
    const apiUrl = 'https://api.line.me/v2/bot/richmenu';
    try {
        console.log('--- 1. 嘗試使用 Axios 直接建立 Rich Menu 結構中...');
        
        const response = await axios.post(apiUrl, richMenuData, {
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json',
            },
        });

        // 成功會回傳 Rich Menu ID
        const richMenuId = response.data.richMenuId;
        console.log(`✅ Rich Menu 結構建立成功，ID: ${richMenuId}`);
        return richMenuId;

    } catch (error) {
        if (error.response) {
            console.error('❌ Rich Menu 建置失敗 (Axios 400)。');
            // 這裡可以得到更詳細的 LINE API 錯誤訊息
            console.error('API 錯誤訊息:', JSON.stringify(error.response.data, null, 2));
        } else {
            console.error('❌ 建立 Rich Menu 時發生網路或未知錯誤:', error.message);
        }
        throw new Error('Rich Menu 建立失敗');
    }
}

// 上傳圖片內容 
async function uploadImageWithAxios(richMenuId, imagePath) {
    const apiUrl = `https://api-data.line.me/v2/bot/richmenu/${richMenuId}/content`;
    const stats = fs.statSync(imagePath);

    if (stats.size > 1024 * 1024) { 
        throw new Error(`圖片檔案大小 ${stats.size} Bytes 超過 1MB 上限。`);
    }

    console.log(`--- 2. 嘗試使用 Axios 上傳圖片 ${imagePath} 中...`);
    
    await axios.post(apiUrl, fs.createReadStream(imagePath), {
        headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': IMAGE_MIME_TYPE, // 使用上面定義的 MIME 類型
            'Content-Length': stats.size,
        },
    });
    
    console.log('✅ 圖片上傳成功 (Axios)。');
}

// 設定為預設選單
async function setDefaultRichMenuWithAxios(richMenuId) {
    const apiUrl = `https://api.line.me/v2/bot/user/all/richmenu/${richMenuId}`;

    console.log('--- 3. 嘗試使用 Axios 設定為預設選單中...');
    
    await axios.post(apiUrl, null, { 
        headers: {
            'Authorization': `Bearer ${accessToken}`,
        },
    });
    
    console.log('✅ 成功設定為預設選單 (Axios)。');
}

// ----------------------------------------------------
// 主程式
// ----------------------------------------------------

async function createAndSetRichMenu() {
    // 00先執行驗證結構
    const isValid = await validateRichMenuObject(richMenuObject);
    if (!isValid) {
        console.log('🛑 驗證失敗，終止 Rich Menu 建立流程。');
        return;
    }

    let richMenuId;

    try {
        // 0. 取得並刪除所有舊的 Rich Menu
        const oldMenus = await getRichMenuList();
        await deleteOldRichMenus(oldMenus);

        // 1. 建立 Rich Menu 結構
        richMenuId = await createRichMenuWithAxios(richMenuObject); 
        // 2. 上傳圖片內容
        await uploadImageWithAxios(richMenuId, IMAGE_FILE_PATH); 
        // 3. 設定為預設選單
        await setDefaultRichMenuWithAxios(richMenuId);
        console.log('✨ Rich Menu 配置更新與部署流程全部完成！');
    } catch (error) {
        console.error('\n🛑 Rich Menu 部署失敗，請檢查錯誤訊息。');
        // 處理 Axios 錯誤
        if (error.response) {
            console.error('API 狀態碼:', error.response.status);
            // 輸出更詳細的錯誤內容
            console.error('詳細錯誤:', JSON.stringify(error.response.data, null, 2));
        } else {
            console.error('程式碼/檔案系統錯誤:', error.message);
        }
    }
}

createAndSetRichMenu();

// PS C:\Users\Omnia\Desktop\line-echo-bot> node create_richmenu.js
// --- 1.1 正在向 LINE API 驗證 Rich Menu 結構...
// ✅ Rich Menu 結構驗證成功 (200 OK)。
// --- 0. 找到 4 個舊 Rich Menu，開始刪除...
// ✅ 成功刪除舊選單 ID: richmenu-a66ff4d1e85756d495d8dc9456eabb9e
// ✅ 成功刪除舊選單 ID: richmenu-620165640702145b9dcc560bf8df0082
// ✅ 成功刪除舊選單 ID: richmenu-f699799f02c7cc38d9683f131e9e17bf
// ✅ 成功刪除舊選單 ID: richmenu-a1f98cac7e84cc7b393d029e98de77de
// --- 1. 嘗試使用 Axios 直接建立 Rich Menu 結構中...
// ✅ Rich Menu 結構建立成功，ID: richmenu-6a66fcad663269f9a6140f6940408913
// --- 2. 嘗試使用 Axios 上傳圖片 richmenu_image.png 中...
// ✅ 圖片上傳成功 (Axios)。
// --- 3. 嘗試使用 Axios 設定為預設選單中...
// ✅ 成功設定為預設選單 (Axios)。
// ✨ Rich Menu 配置更新與部署流程全部完成！

// 如果忘記richMenuId
// 用cURL 查詢所有 Rich Menu 的指令，請替換 {CHANNEL_ACCESS_TOKEN}
// Invoke-RestMethod -Uri "https://api.line.me/v2/bot/richmenu/list" `
// -Method Get `
// -Headers @{ "Authorization" = "Bearer {CHANNEL_ACCESS_TOKEN}" }