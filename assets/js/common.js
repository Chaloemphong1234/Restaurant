/* assets/js/common.js */
(() => {
  function setActiveNav(){
    const page = document.body.dataset.page;
    document.querySelectorAll(".nav a").forEach(a=>{
      a.classList.toggle("active", a.dataset.nav === page);
    });
  }
  function wireLogout(){
    const btn = document.getElementById("btnLogout");
    if(btn) btn.addEventListener("click", ()=> window.Auth.logout());
  }
  window.UI = { setActiveNav, wireLogout };
})();
// Backward-compat alias
window.UICommon = window.UI;
