// 只更新圖片使用此程式檔案

require('dotenv').config();
const fs = require('fs');
const axios = require('axios');

// 💡替換為您要更新的 Rich Menu ID
const TARGET_RICH_MENU_ID = 'richmenu-a66ff4d1e85756d495d8dc9456eabb9e'; 

// 💡替換為您的新圖片檔案路徑和類型
const NEW_IMAGE_FILE_PATH = 'richmenu_new_image.png'; 
const IMAGE_MIME_TYPE = 'image/png'; // 確保與您的新圖片類型一致

// ===================================================================
// 核心函式：上傳圖片內容 (Axios)
// ===================================================================

async function uploadImageWithAxios(richMenuId, imagePath) {
    const apiUrl = `https://api-data.line.me/v2/bot/richmenu/${richMenuId}/content`;
    const accessToken = process.env.LINE_CHANNEL_ACCESS_TOKEN;
    
    // 檢查檔案是否存在
    if (!fs.existsSync(imagePath)) {
         throw new Error(`找不到圖片檔案：${imagePath}，請檢查路徑和檔名。`);
    }

    const stats = fs.statSync(imagePath);
    if (stats.size > 1024 * 1024) { 
        throw new Error(`圖片檔案大小 ${stats.size} Bytes 超過 1MB 上限。`);
    }

    try {
        console.log(`--- 正在上傳新圖片 ${imagePath} 到 Rich Menu ID: ${richMenuId} ---`);
        
        await axios.post(apiUrl, fs.createReadStream(imagePath), {
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': IMAGE_MIME_TYPE, 
                'Content-Length': stats.size,
            },
        });
        
        console.log('✅ 圖片上傳成功！Rich Menu 已更新。');

    } catch (error) {
        console.error('\n🛑 圖片更新失敗。');
        if (error.response) {
            console.error('API 狀態碼:', error.response.status);
            console.error('詳細錯誤:', JSON.stringify(error.response.data, null, 2));
        } else {
            console.error('程式碼/檔案系統錯誤:', error.message);
        }
    }
}

uploadImageWithAxios(TARGET_RICH_MENU_ID, NEW_IMAGE_FILE_PATH);