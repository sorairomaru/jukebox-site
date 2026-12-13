const firebaseConfig = {
  apiKey: "AIzaSyCpxkOCrAjqD546uAS_EphDS5CemuJy59s",
  authDomain: "player-5f939.firebaseapp.com",
  databaseURL: "https://player-5f939-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "player-5f939",
  storageBucket: "player-5f939.firebasestorage.app",
  messagingSenderId: "547215751927",
  appId: "1:547215751927:web:2e15e53ef4ee7ef11531f2",
  measurementId: "G-K79JSXENG3"
};
const YOUTUBE_API_KEY = "AIzaSyAiAORpatR5ZE9Xgd-CciKcZmRnbDtxAHI";


firebase.initializeApp(firebaseConfig);
const db = firebase.database();

let queue = [];
let queueKeys = [];

const titleCache = {};

let loopMode = "none";

let history = [];
let historyKeys = [];

let playlists = {};
let playlistKeys = [];

/* ----------------
Queue Watch
---------------- */

function watchQueue() {

 db.ref("queue").on("value", snap => {

  const data = snap.val() || {};

  queue = Object.values(data);
  queueKeys = Object.keys(data);

  updateQueueUI();

 });

}

/* ----------------
Send URL
---------------- */

function send() {

 const input = document.getElementById("url");
 if (!input) return;

 let url = input.value.trim();
 if (!url) return;
 
 const qset = {
  url:url,
  loop:"off"
 };

 db.ref("queue").push(qset);
 
 let i = queue.length - 1;
 while(i > 1 && queue[i-1].loop === "on"){
  moveUp(i);
  i = i - 1;
 }

 /* 履歴追加 */
 db.ref("history").push(url);

 input.value = "";

}

function once_send() {

 const input = document.getElementById("url");
 if (!input) return;

 let url = input.value.trim();
 if (!url) return;

 db.ref("once").set({
  url:url,
  time:Date.now()
 });

 /* 履歴追加 */
 db.ref("history").push(url);

 input.value = "";

}

/* ----------------
Queue UI
---------------- */

function updateQueueUI() {

 const list = document.getElementById("queue");
 if (!list) return;

 list.innerHTML = "";

 queue.forEach((qset, i) => {

  const id = getID(qset.url);
  const thumb = `https://img.youtube.com/vi/${id}/mqdefault.jpg`;

  const li = document.createElement("li");

  const title = titleCache[qset.url] || "読み込み中...";

  let buttons = "";
  let loops = "";

  /* --- 1番目（再生中） --- */

  if (i === 0) {

   buttons = `<span style="color:red;font-weight:bold">▶ 再生中</span>`;

   li.style.background = "#333";
   li.style.borderLeft = "5px solid red";

  }

  /* --- 2番目以降 --- */

  else {

   buttons = `
   <button onclick="forcePlay(${i})">▶</button>
   <button onclick="moveTop(${i})">↑↑</button>
   <button onclick="moveUp(${i})">↑</button>
   <button onclick="moveDown(${i})">↓</button>
   <button onclick="moveBot(${i})">↓↓</button>
   <button onclick="removeQueue('${queueKeys[i]}')">削除</button>
   `;

  }
  if(qset.loop == "on"){
    loops = `<button onclick="loopSelect(${i})">Loop■</button>`;
  }else{
    loops = `<button class="off" onclick="loopSelect(${i})">Loop□</button>`;
  }           
  li.innerHTML = `
  <div style="display:flex;gap:10px;align-items:flex-start">

    <img src="${thumb}" width="120">

    <div style="flex:1">

      <div style="font-weight:bold;white-space:nowrap">${title}</div>
      <div style="font-size:12px;color:#aaa;white-space:nowrap">${qset.url}</div>

      <div style="margin-top:5px">
      ${loops}
      ${buttons}
      </div>

    </div>

  </div>
  `;

  list.appendChild(li);

  if (!titleCache[qset.url]) {
   fetchTitle(qset.url);
  }

 });

}

/* ----------------
Title Fetch
---------------- */

function fetchTitle(url) {

 fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`)
  .then(r => r.json())
  .then(data => {

   titleCache[url] = data.title;
   updateQueueUI();

  })
  .catch(() => {

   titleCache[url] = "タイトル取得失敗";

  });

}

/* ----------------
Force Play
---------------- */

// function forcePlay(index,key) {

 // db.ref("control").set({
 //  type: "force",
 //  url: queue[index],
 //  time: Date.now()
 // });

// }
function forcePlay(index){

 if(index === 0) return;

 const updates = {};

 const targetKey = queueKeys[index];
 const currentKey = queueKeys[0];

 const targetQset = queue[index];
 const currentQset = queue[0];
  
 /* 押した動画を一番上に */
 updates["queue/" + currentKey] = targetQset;
 updates["queue/" + targetKey] = null;

 db.ref().update(updates);

 db.ref("control").set({
  type:"reload",
  time:Date.now()
 });

 if(loopMode==="all"){
  db.ref("queue").push(currentQset);
 }else if(loopMode==="select" && currentQset.loop === "on"){
  db.ref("queue").push(currentQset);    
 }

}



/* ----------------
Reload
---------------- */

function reload() {

 db.ref("control").set({
  type: "reload",
  time: Date.now()
 });

}

/* ----------------
loop-1
---------------- */

function loopOne() {

 db.ref("control").set({
  type: "loopOne",
  time: Date.now()
 });

}

/* ----------------
loop-all
---------------- */

function loopAll() {

 db.ref("control").set({
  type: "loopAll",
  time: Date.now()
 });

}

/* ----------------
Skip
---------------- */

function skip() {

 db.ref("control").set({
  type: "skip",
  time: Date.now()
 });

}

/* ----------------
Remove Queue
---------------- */

function removeQueue(key) {

 db.ref("queue/" + key).remove();

}

/* ----------------
Move Top
---------------- */

function moveTop(index) {

 if (index <= 1) return;

 const updates = {};
 for(i = index; i > 1; i--){
   updates["queue/" + queueKeys[i]] = queue[i - 1];
 }
 updates["queue/" + queueKeys[1]] = queue[index];

 db.ref().update(updates);

}

/* ----------------
Move Up
---------------- */

function moveUp(index) {

 if (index <= 1) return;

 const updates = {};

 updates["queue/" + queueKeys[index]] = queue[index - 1];
 updates["queue/" + queueKeys[index - 1]] = queue[index];

 db.ref().update(updates);

}

/* ----------------
Move Down
---------------- */

function moveDown(index) {

 if (index >= queue.length - 1) return;

 const updates = {};

 updates["queue/" + queueKeys[index]] = queue[index + 1];
 updates["queue/" + queueKeys[index + 1]] = queue[index];

 db.ref().update(updates);

}

/* ----------------
Move Bot
---------------- */

function moveBot(index) {
 
 if (index >= queue.length - 1) return;

 const updates = {};
 for(i = index; i < queue.length - 1; i++){
   updates["queue/" + queueKeys[i]] = queue[i + 1];
 }
 updates["queue/" + queueKeys[queue.length - 1]] = queue[index];

 db.ref().update(updates);

}

/* ----------------
Loop Select
---------------- */

function loopSelect(index) {
 
 const updates = {};
 let loop;

 if(queue[index].loop == "on"){
  loop = "off";
 }else{
  loop = "on";
 }
 const qset = {
  url:queue[index].url,
  loop:loop
 };
 updates["queue/" + queueKeys[index]] = qset;

 db.ref().update(updates);

}

/* ----------------
YouTube ID Extract
---------------- */

function getID(url) {

 // const reg = /(?:youtube\.com\/(?:.*v=|v\/|embed\/|shorts\/)|youtu\.be\/)([^#\&\?]{11})/;

 // const match = url.match(reg);

 // if (match) return match[1];

 // return url;

  try {
    const u = new URL(url);

    // watch?v=
    if (u.searchParams.get("v")) {
      return u.searchParams.get("v");
    }

    // youtu.be
    if (u.hostname === "youtu.be") {
      return u.pathname.slice(1);
    }

    // shorts
    if (u.pathname.startsWith("/shorts/")) {
      return u.pathname.split("/")[2];
    }

    return null;
  } catch {
    return null;
  }
  
}

/* ----------------
Loop
---------------- */

function watchLoop(){

 db.ref("loop/mode").on("value",snap=>{

  loopMode = snap.val() || "none";

  updateLoopUI();

 });

}
function updateLoopUI(){

 const el = document.getElementById("loopStatus");
 if(!el) return;

 if(loopMode==="none") el.textContent="ループなし";
 if(loopMode==="one") el.textContent="一曲ループ";
 if(loopMode==="all") el.textContent="全曲ループ";
 if(loopMode==="select") el.textContent="選択ループ";

}
function toggleLoop(){

 let next="none";

 if(loopMode==="none") next="one";
 else if(loopMode==="one") next="all";
 else if(loopMode==="all") next="select";
 else next="none";

 db.ref("loop").set({
  mode:next
 });

}


/* ----------------
History
---------------- */
//履歴監視
function watchHistory(){

 db.ref("history").on("value",snap=>{

  const data=snap.val()||{};

  history = Object.values(data).reverse();
  historyKeys = Object.keys(data).reverse();

  limitHistory();

  updateHistoryUI();

 });

}
//最大20件制限
function limitHistory(){

 if(history.length<=50) return;

 const removeCount = history.length - 20;

 for(let i=0;i<removeCount;i++){
  db.ref("history/"+historyKeys[historyKeys.length-1-i]).remove();
 }

}
//履歴UI
function updateHistoryUI(){

 const list=document.getElementById("history");
 if(!list) return;

 list.innerHTML="";

 history.forEach((url,i)=>{

  if(!titleCache[url]){
   fetchTitle(url);
  }
   
  const id=getID(url);
  const thumb=`https://img.youtube.com/vi/${id}/mqdefault.jpg`;

  const title=titleCache[url]||"読み込み中...";

  const li=document.createElement("li");

  li.innerHTML=`

  <div style="display:flex;gap:10px;align-items:flex-start">

   <img src="${thumb}" width="120">

   <div style="flex:1">

    <div style="font-weight:bold;white-space:nowrap">${title}</div>
    <div style="font-size:12px;color:#aaa;white-space:nowrap">${url}</div>

    <div style="margin-top:5px">

     <button onclick="addToQueue('${url}')">キュー追加</button>
     <button onclick="removeHistory('${historyKeys[i]}')">削除</button>

    </div>

   </div>

  </div>

  `;

  list.appendChild(li);


 });

}
//キュー追加ボタン
function addToQueue(url){

 const qset = {
  url:url,
  loop:"off"
 };
 db.ref("queue").push(qset);

}
//履歴削除
function removeHistory(key){

 db.ref("history/"+key).remove();

}

/* ----------------
PlayList
---------------- */

function openPlaylistManager(){

 document.getElementById("playlistModal").style.display="flex";
 watchPlaylists();

}

function closePlaylistManager(){

 document.getElementById("playlistModal").style.display="none";

}

//プレイリスト読み込み

function inputPlaylist(){
 const input = document.getElementById("playlistName").value.trim();
 if(!input){
  alert("URLを入力してください");
  return;
 }
 fetchPlaylist(input);  
}



// 再生リストURLからIDを抽出
function extractPlaylistID(url) {
    try {
        const parsed = new URL(url);
        return parsed.searchParams.get("list");
    } catch {
        return null;
    }
}

// YouTube再生リストを取得
async function fetchPlaylist(playlistURL) {
    const playlistID = extractPlaylistID(playlistURL);
    if (!playlistID) {
        alert("再生リストURLが正しくありません");
    }
    
    // ① 再生リスト名を取得
    const playlistInfoURL =
        `https://www.googleapis.com/youtube/v3/playlists` +
        `?part=snippet&id=${playlistID}` +
        `&key=${YOUTUBE_API_KEY}`;
    const infoResponse = await fetch(playlistInfoURL);
    const infoData = await infoResponse.json();
    if (!infoResponse.ok || !infoData.items?.length) {
        alert("再生リスト情報を取得できませんでした");
    }
    const playlistName = infoData.items[0].snippet.title;

    // ② 再生リスト内の動画を取得
    let videos = [];
    let nextPageToken = "";
    do {
        const itemsURL =
            `https://www.googleapis.com/youtube/v3/playlistItems` +
            `?part=snippet&playlistId=${playlistID}` +
            `&maxResults=50` +
            `&key=${YOUTUBE_API_KEY}` +
            (nextPageToken ? `&pageToken=${nextPageToken}` : "");
        const response = await fetch(itemsURL);
        const data = await response.json();
        if (!response.ok) {
            alert("動画一覧の取得に失敗しました");
        }
        data.items.forEach(item => {
            const videoID = item.snippet.resourceId.videoId;
            if (videoID) {
                videos.push(
                    `https://www.youtube.com/watch?v=${videoID}`
                );
            }
        });
        nextPageToken = data.nextPageToken || "";
    } while (nextPageToken);

    // ③ 指定された構造体に格納
    const playlist = {
        name: playlistName,
        items: {}
    };
    videos.forEach((url, index) => {
        playlist.items[index] = url;
    });
  db.ref("playlists").push(playlist);
  document.getElementById("playlistName").value="";
}



//プレイリスト保存

function savePlaylist(){

 const name = document.getElementById("playlistName").value.trim();

 if(!name){
  alert("保存名を入力してください");
  return;
 }

 if(queue.length === 0){
  alert("キューが空です");
  return;
 }

 const playlist = {
  name:name,
  items:queue
 };

 db.ref("playlists").push(playlist);

 document.getElementById("playlistName").value="";

}


//プレイリスト監視

function watchPlaylists(){

 db.ref("playlists").on("value",snap=>{

  playlists = snap.val() || {};
  playlistKeys = Object.keys(playlists);

  updatePlaylistUI();

 });

}

//プレイリストUI

function updatePlaylistUI(){

 const list=document.getElementById("playlistList");
 if(!list) return;

 list.innerHTML="";

 playlistKeys.forEach(key=>{

  const pl = playlists[key];

  const li=document.createElement("li");

  li.innerHTML=`

  <div style="border:1px solid #ccc;padding:10px;margin-bottom:10px">

  <b>${pl.name}</b> (${pl.items.length}曲)

  <div style="margin-top:5px">

  <button onclick="playlistAdd('${key}')">キューに追加</button>

  <button onclick="playlistOverwrite('${key}')">キューを上書き</button>

  <button onclick="playlistDelete('${key}')">削除</button>

  </div>

  </div>

  `;

  list.appendChild(li);

 });

}

//キューに追加

function playlistAdd(key){

 const items = playlists[key].items;

 items.forEach(url=>{
  const qset = {
   url:url,
   loop:"off"
  };
  db.ref("queue").push(qset);
 });

}

//キュー上書き

function playlistOverwrite(key){

 if(!confirm("現在のキューを全削除してプレイリストを読み込みますか？")){
  return;
 }

 db.ref("queue").remove().then(()=>{

  const items = playlists[key].items;

  items.forEach(url=>{
   const qset = {
    url:url,
    loop:"off"
   };
   db.ref("queue").push(qset);
  });

 });

}

//プレイリスト削除

function playlistDelete(key){

 if(!confirm("プレイリストを削除しますか？")){
  return;
 }

 db.ref("playlists/"+key).remove();

}

window.onclick=function(e){

 const modal=document.getElementById("playlistModal");

 if(e.target===modal){
  closePlaylistManager();
 }

}

/* ----------------
Start
---------------- */

watchQueue();
watchLoop();
watchHistory();
