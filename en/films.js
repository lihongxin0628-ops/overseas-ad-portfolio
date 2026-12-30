const player=document.querySelector("video"),play=document.querySelector(".go"),errorBox=document.querySelector("#issue");
const copyButton=document.querySelector(".copy");
document.documentElement.classList.add("js");
player.controls=false;
function start(){
 errorBox.hidden=true;
 play.hidden=true;
 player.controls=true;
 player.play().catch(()=>{if(!player.error){play.hidden=false;player.controls=false}});
}
play.addEventListener("click",start);
player.addEventListener("ended",()=>{player.controls=false;play.hidden=false;player.currentTime=0});
player.addEventListener("error",()=>{errorBox.hidden=false});
document.querySelector("#retry").addEventListener("click",()=>{player.load();start()});
copyButton.hidden=false;
copyButton.addEventListener("click",async()=>{
 try {
   await navigator.clipboard.writeText(location.href);
   copyButton.querySelector("span").textContent="Link copied";
   setTimeout(()=>{copyButton.querySelector("span").textContent="Copy film link"},1900);
 } catch {window.prompt("Copy the link to this film",location.href)}
});
document.addEventListener("keydown",e=>{
 if(e.altKey||e.shiftKey||e.ctrlKey||e.metaKey||e.target.closest("video,input,button,textarea"))return;
 if(e.key==="ArrowRight")document.querySelector("[rel=next]").click();
 if(e.key==="ArrowLeft")document.querySelector("[rel=prev]").click();
});