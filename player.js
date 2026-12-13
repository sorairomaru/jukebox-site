const firebaseConfig = {
  apiKey: "AIzaSyCpx...",
  authDomain: "player-5f939.firebaseapp.com",
  databaseURL: "https://player-5f939-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "player-5f939"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.database();

let player;
let queue=[];
let queueKeys=[];
let loop=false;
let loopMode="none";

function onYouTubeIframeAPIReady(){

 player = new YT.Player('player',{
  height:'100%',
  width:'100%',
  events:{
   'onStateChange':onStateChange
  }
 });

 watchQueue();
 watchLoop();
 watchControl();
 watchOnce();

}

function onStateChange(e){

 if(e.data===0){

  if(loop){
   reload();
   return;
  }
  
  if(loopMode==="one"){
    reload();
    return;
  }  
   
  if(loopMode==="all"){

    if(queue.length>0){
  
     const firstKey = queueKeys[0];
     const firstQset = queue[0];
  
     db.ref("queue/"+firstKey).remove();
  
     db.ref("queue").push(firstQset);
  
    }
  
    return;
  }

  if(loopMode==="select" && queue[0].loop === "on"){

    if(queue.length>0){
  
     const firstKey = queueKeys[0];
     const firstQset = queue[0];
  
     db.ref("queue/"+firstKey).remove();
  
     db.ref("queue").push(firstQset);
  
    }
  
    return;
  }

  playNext();

 }

}

function watchQueue(){

 db.ref("queue").on("value",snap=>{

  const data=snap.val()||{};

  queue=Object.values(data);
  queueKeys=Object.keys(data);

  if(player && player.getPlayerState()!=1 && queue.length>0){
   loadVideo(queue[0].url);
  }

 });

}

function watchControl(){

 db.ref("control").on("value",snap=>{

  const cmd=snap.val();
  if(!cmd) return;

  if(cmd.type==="reload") reload();
  if(cmd.type==="skip") skip();
  if(cmd.type==="force") loadVideo(cmd.url);

 });

}

function watchLoop(){

 db.ref("loop/mode").on("value",snap=>{

  loopMode = snap.val() || "none";

 });

}

function watchOnce(){

 db.ref("once").on("value",snap=>{

  const cmd=snap.val();
  if(!cmd) return;
  const id=getID(cmd.url);
  player.loadVideoById(id);
 });

}

function loadVideo(url){

 const id=getID(url);
 player.loadVideoById(id);

}

function playNext(){

 if(queue.length===0) return;

 const currentKey=queueKeys[0];
 db.ref("queue/"+currentKey).remove();

}

function reload(){

 if(queue.length===0) return;
 loadVideo(queue[0].url);

}

function skip(){
  if(loopMode==="all"){
    if(queue.length>0){
     const firstKey = queueKeys[0];
     const firstUrl = queue[0];
     db.ref("queue/"+firstKey).remove();
     db.ref("queue").push(firstUrl); 
    }
  }else if(loopMode==="select" && queue[0].loop === "on"){
    if(queue.length>0){
     const firstKey = queueKeys[0];
     const firstUrl = queue[0];
     db.ref("queue/"+firstKey).remove();
     db.ref("queue").push(firstUrl); 
    }
  }else{
    playNext();
  }
  reload();
}

function toggleLoop(){

 loop=!loop;
 alert("Loop:"+loop);

}

function getID(url){

 // const reg =
 // /(?:youtube\.com\/(?:.*v=|v\/|embed\/)|youtu\.be\/)([^#\&\?]{11})/;

 // const match = url.match(reg);

 // if(match) return match[1];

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
