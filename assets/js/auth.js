/* assets/js/auth.js */
(() => {
  const KEY = "resto_auth_v1";
  const PASS = "1234"; // เปลี่ยนรหัสได้ที่นี่

  function isLoggedIn(){
    try { return localStorage.getItem(KEY) === "1"; } catch { return false; }
  }
  function requireAuth(){
    if(!isLoggedIn()){
      location.href = "login.html";
    }
  }
  function login(pass){
    if(String(pass||"").trim() === PASS){
      localStorage.setItem(KEY, "1");
      return true;
    }
    return false;
  }
  function logout(){
    localStorage.removeItem(KEY);
    location.href = "login.html";
  }

  window.Auth = { isLoggedIn, requireAuth, login, logout };
})();
// Backward-compat: initLogin() for older login.html
window.initLogin = function(){
  const form = document.getElementById("loginForm");
  const pass = document.getElementById("password");
  const msg = document.getElementById("loginMsg");
  if(!form || !pass) return;
  if(window.Auth && Auth.isLoggedIn()) { location.href="index.html"; return; }
  form.addEventListener("submit",(e)=>{
    e.preventDefault();
    if(Auth.login(pass.value)) location.href="index.html";
    else if(msg) msg.textContent = "รหัสผ่านไม่ถูกต้อง กรุณาลองใหม่";
  });
};
