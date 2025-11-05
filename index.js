// index.js

// 載入環境變數
require('dotenv').config();

const express = require('express');
const { middleware, messagingApi } = require('@line/bot-sdk');
const axios = require('axios'); // 導入 axios

// 設置 Bot 的連線資訊
// 從 .env 取得
const config = {
  channelAccessToken: process.env.LINE_CHANNEL_ACCESS_TOKEN,
  channelSecret: process.env.LINE_CHANNEL_SECRET,
};

// 建立 LINE Messaging API Client
// 用於發送訊息
const client = new messagingApi.MessagingApiClient(config);

// 建立 Express 應用程式
const app = express();
const PORT = process.env.PORT || 8081;

// ⭐️ 新增：使用者狀態暫存物件
// 備註：在正式環境中，建議使用 Redis 或資料庫來儲存
const userStates = {};

// Star Wars API 查詢函式 (多種資源)
/**
 * 核心查詢函式
 * @param {string} resource - 資源類型 (people, planets, starships)
 * @param {string} id - 資源 ID
 */
async function queryStarWarsAPI(resource, id) {
  const apiUrl = `https://swapi.dev/api/${resource}/${id}/`;
  const resourceNameMap = {
      'people': '角色',
      'planets': '星球',
      'starships': '星艦'
  };
  const displayName = resourceNameMap[resource] || resource;

  try {
    const response = await axios.get(apiUrl);
    const data = response.data;
    let formattedText = `⭐️ Star Wars ${displayName} ID: ${id} ⭐️\n`;
    
    // 根據資源類型格式化輸出 (只挑 5 個重點)
    switch (resource) {
        case 'people':
            formattedText += `姓名 (name): ${data.name}\n`;
            formattedText += `身高 (height): ${data.height} cm\n`;
            formattedText += `體重 (mass): ${data.mass} kg\n`;
            formattedText += `髮色 (hair_color): ${data.hair_color}\n`;
            formattedText += `出生年份 (birth_year): ${data.birth_year}`;
            break;
        case 'planets':
            formattedText += `名稱 (name): ${data.name}\n`;
            formattedText += `氣候 (climate): ${data.climate}\n`;
            formattedText += `地形 (terrain): ${data.terrain}\n`;
            formattedText += `重力 (gravity): ${data.gravity}\n`;
            formattedText += `人口 (population): ${data.population}`;
            break;
        case 'starships':
            formattedText += `名稱 (name): ${data.name}\n`;
            formattedText += `型號 (model): ${data.model}\n`;
            formattedText += `製造商 (manufacturer): ${data.manufacturer}\n`;
            formattedText += `星艦等級 (starship_class): ${data.starship_class}\n`;
            formattedText += `乘員數 (crew): ${data.crew}`;
            break;
        default:
            // 備用：如果未來新增類型，顯示前 5 個 key
            const keys = Object.keys(data).slice(0, 5);
            keys.forEach(key => {
                formattedText += `${key}: ${data[key]}\n`;
            });
    }
    return formattedText;

  } catch (error) {
    if (error.response && error.response.status === 404) {
        return `錯誤：找不到 ID 為 ${id} 的 ${displayName}。`;
    }
    console.error(`SWAPI 查詢 [${resource}/${id}] 失敗:`, error.message);
    return `抱歉，查詢 Star Wars ${displayName} API 時發生錯誤。`;
  }
}

// 異步處理事件函式 (已更新狀態管理邏輯)
async function handleEvent(event) {
  if (event.type !== 'message' || event.message.type !== 'text') {
    return Promise.resolve(null);
  }
  
  // 取得使用者 ID 和當前狀態
  const userId = event.source.userId;
  const currentState = userStates[userId];
  const userText = event.message.text.trim();
  let replyText = '';

  // 1. 檢查是否為「新指令」(Rich Menu 點擊)
  if (userText === '查詢人物') {
      replyText = '您好！請輸入您想查詢人物的【ID】 (純數字)。';
      userStates[userId] = 'awaiting_people_id'; // 設置狀態

  } else if (userText === '查詢星球') {
      replyText = '您好！請輸入您想查詢星球的【ID】 (純數字)。';
      userStates[userId] = 'awaiting_planets_id'; // 設置狀態

  } else if (userText === '查詢星艦') {
      replyText = '您好！請輸入您想查詢星艦的【ID】 (純數字)。';
      userStates[userId] = 'awaiting_starships_id'; // 設置狀態

  } else if (userText === '功能開發中') {
      replyText = '功能開發中';
      delete userStates[userId]; // 取消任何等待中的查詢

  } else if (userText === '登入') {
      replyText = '您已點擊【登入】';
      delete userStates[userId]; // 取消任何等待中的查詢

  // 2. 如果不是新指令，檢查是否為「等待中的 ID 輸入」
  } else if (currentState) {
      const isNumeric = /^\d+$/.test(userText);
      
      // 2a. 使用者輸入了純數字 ID
      if (isNumeric) {
          let resource = '';
          if (currentState === 'awaiting_people_id') resource = 'people';
          else if (currentState === 'awaiting_planets_id') resource = 'planets';
          else if (currentState === 'awaiting_starships_id') resource = 'starships';
          
          if (resource) {
              replyText = await queryStarWarsAPI(resource, userText);
              delete userStates[userId]; // 查詢完成，清除狀態
          } else {
              // 狀態錯誤 (理論上不應發生)
              replyText = '發生內部錯誤，請重新點擊選單。';
              delete userStates[userId];
          }
      
      // 2b. 使用者在等待 ID 狀態下，輸入了非數字 (例如 "abc" 或 "星球1")
      } else {
          let stateName = '';
          if (currentState === 'awaiting_people_id') stateName = '角色';
          else if (currentState === 'awaiting_planets_id') stateName = '星球';
          else if (currentState === 'awaiting_starships_id') stateName = '星艦';
          
          replyText = `您目前正在查詢【${stateName}】\n請輸入【純數字 ID】。若要切換功能，請點擊下方選單。`;
          // 狀態保持不變，繼續等待
      }

  // 3. 如果不是新指令，也不是等待中的 ID (Echo Bot 邏輯)
  } else {
      replyText = `無法辨識您的需求「${userText}」。\n若需要 Star Wars 查詢服務，請點擊下方選單。`;
  }

  // 建立回覆訊息物件 (Echo Bot: 回覆相同文字)
  // const echoMessage = {
  //   type: 'text',
  //   text: event.message.text, // 回覆使用者傳來的文字
  // };

  // 建立回覆訊息物件
  const replyMessage = {
    type: 'text',
    text: replyText,
  };

  // 使用 reply API 回覆訊息
  return client.replyMessage({
    replyToken: event.replyToken,
    messages: [replyMessage],
    // messages: [echoMessage],
  })
  .catch((err) => {
    console.error('Reply Message Error:', err);
    // 雖然發生錯誤，但仍回傳 Promise.resolve(null) 讓 Express 繼續執行
    return Promise.resolve(null);
  });
}
// ----------------------------------------------------
// 設置 Webhook 路由
// ----------------------------------------------------

// 必須使用 LINE 提供的 middleware 來驗證請求是否真的來自 LINE 平台
app.post('/webhook', middleware(config), (req, res) => {
  // req.body.events 是一個事件陣列，需要使用 Promise.all 處理所有事件
  Promise.all(req.body.events.map(handleEvent))
    .then((result) => res.json(result))
    .catch((err) => {
      console.error(err.status);
      console.error(err.stack);
      // 處理失敗回覆 500 狀態碼
      res.status(500).end();
    });
});

// 啟動伺服器
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
  console.log(`Webhook URL path is: /webhook`);
});