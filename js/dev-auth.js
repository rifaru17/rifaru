/* =============================================================
   NAV-RS — INTERACTIVE 3D ROBOT ADMIN AUTH MODULE ("VOLT")
   3D Head Tracking, Turns on Password, 2FA Google Authenticator
   ============================================================= */

(function (window) {
  "use strict";

  var STORAGE_TOKEN_KEY = "nav_rs_admin_token";
  var STORAGE_DEVICE_KEY = "nav_rs_device_token";
  var STORAGE_DEVICE_ID_KEY = "nav_rs_device_id";
  var STORAGE_PREAUTH_KEY = "nav_rs_preauth_token";
  var SESSION_DURATION_MS = 24 * 60 * 60 * 1000; // 1 day / 24 hours

  var preAuthChallengeToken = null;
  var onAuthSuccessCallback = null;
  var robotInitialized = false;

  // Robot State
  var done = false;
  var lastSaid = "";

  function getOrCreateDeviceId() {
    try {
      var id = localStorage.getItem(STORAGE_DEVICE_ID_KEY);
      if (!id) {
        id = "dev_" + Math.random().toString(36).substring(2, 11) + "_" + Date.now().toString(36);
        localStorage.setItem(STORAGE_DEVICE_ID_KEY, id);
      }
      return id;
    } catch (e) {
      return "device_browser_fallback";
    }
  }

  function getDeviceToken() {
    try {
      return localStorage.getItem(STORAGE_DEVICE_KEY) || "";
    } catch (e) {
      return "";
    }
  }

  function setDeviceToken(token) {
    try {
      if (token) {
        localStorage.setItem(STORAGE_DEVICE_KEY, token);
      } else {
        localStorage.removeItem(STORAGE_DEVICE_KEY);
      }
    } catch (e) {}
  }

  function getStoredSession() {
    try {
      var raw = localStorage.getItem(STORAGE_TOKEN_KEY);
      if (!raw) return null;
      if (raw.startsWith("{")) {
        var data = JSON.parse(raw);
        if (data && data.token) {
          // Check 1-day client-side expiration
          if (data.expiresAt && Date.now() > data.expiresAt) {
            localStorage.removeItem(STORAGE_TOKEN_KEY);
            return null;
          }
          return data;
        }
      }
      // Raw string token fallback
      return { token: raw, user: "rsudhbk", expiresAt: Date.now() + SESSION_DURATION_MS };
    } catch (e) {
      return null;
    }
  }

  function setStoredSession(token, user) {
    try {
      if (token) {
        var record = {
          token: token,
          user: user || "rsudhbk",
          expiresAt: Date.now() + SESSION_DURATION_MS,
          savedAt: Date.now()
        };
        localStorage.setItem(STORAGE_TOKEN_KEY, JSON.stringify(record));
      } else {
        localStorage.removeItem(STORAGE_TOKEN_KEY);
      }
    } catch (e) {}
  }

  function getStoredToken() {
    var sess = getStoredSession();
    return sess ? sess.token : "";
  }

  function setStoredToken(token) {
    setStoredSession(token, "rsudhbk");
  }

  function getPreAuthToken() {
    try {
      return sessionStorage.getItem(STORAGE_PREAUTH_KEY) || "";
    } catch (e) {
      return "";
    }
  }

  function setPreAuthToken(token) {
    try {
      if (token) {
        sessionStorage.setItem(STORAGE_PREAUTH_KEY, token);
      } else {
        sessionStorage.removeItem(STORAGE_PREAUTH_KEY);
      }
    } catch (e) {}
  }

  // ─── CHECK ACTIVE ADMIN SESSION (1-Day Persistence) ───
  function checkSession(callback) {
    var session = getStoredSession();
    if (!session || !session.token) {
      if (typeof callback === "function") callback(false);
      return;
    }

    // Check 1-day expiration
    if (session.expiresAt && Date.now() > session.expiresAt) {
      setStoredSession(null);
      if (typeof callback === "function") callback(false);
      return;
    }

    fetch("/api/auth/check", {
      method: "GET",
      headers: {
        "Authorization": "Bearer " + session.token,
        "Accept": "application/json"
      }
    })
      .then(function (res) {
        if (!res.ok) {
          if (res.status === 401 || res.status === 403) {
            setStoredSession(null);
            if (typeof callback === "function") callback(false);
            return null;
          }
          throw new Error("HTTP " + res.status);
        }
        return res.json();
      })
      .then(function (data) {
        if (!data) return;
        if (data.authenticated) {
          if (typeof callback === "function") callback(true, data.user || session.user);
        } else {
          setStoredSession(null);
          if (typeof callback === "function") callback(false);
        }
      })
      .catch(function (err) {
        console.warn("DevAuth checkSession fallback verification:", err);
        // If session timestamp is still valid (< 24 hours), maintain active session across refreshes
        if (session && session.expiresAt && Date.now() < session.expiresAt) {
          if (typeof callback === "function") callback(true, session.user || "rsudhbk");
          return;
        }
        if (typeof callback === "function") callback(false);
      });
  }

  // ─── SPEECH & MOOD HELPERS ───
  function say(text) {
    var bubble = document.getElementById("bubble");
    var bubbleText = document.getElementById("bubbleText");
    if (!bubble || !bubbleText || text === lastSaid) return;
    lastSaid = text;
    bubbleText.textContent = text;
    bubble.classList.remove("pop");
    void bubble.offsetWidth;
    bubble.classList.add("pop");
  }

  function setMood(mood) {
    var robot = document.getElementById("robot");
    if (robot && !done) robot.dataset.mood = mood;
  }

  function look(x, y) {
    var eyes = document.getElementById("eyes");
    if (eyes) {
      eyes.style.setProperty("--lx", x + "px");
      eyes.style.setProperty("--ly", y + "px");
    }
  }

  function tilt(ry, rx) {
    var head3d = document.getElementById("head3d");
    if (head3d) {
      head3d.style.setProperty("--ry", ry + "deg");
      head3d.style.setProperty("--rx", rx + "deg");
    }
  }

  function followTyping(input) {
    if (!input) return;
    var ratio = Math.min(input.value.length / 20, 1);
    look(-6 + 12 * ratio, 5);
    tilt(-5 + 10 * ratio, -8);
  }

  function turnAway(on) {
    var robot = document.getElementById("robot");
    if (robot) robot.classList.toggle("is-turned", on);
  }

  function hype(on) {
    var robot = document.getElementById("robot");
    if (!robot || done) return;
    if (on && robot.classList.contains("is-pressed")) return;
    robot.classList.toggle("is-hyped", on);
    if (on) {
      turnAway(false);
      setMood("excited");
      say("Siap masuk portal admin? Klik tombolnya!");
    } else {
      setMood("idle");
    }
  }

  function confettiEffect() {
    var colors = ["#2563eb", "#10b981", "#f59e0b", "#ef4444", "#38bdf8"];
    var btn = document.getElementById("loginBtn");
    if (!btn) return;
    var rect = btn.getBoundingClientRect();
    var ox = rect.left + rect.width / 2;
    var oy = rect.top;

    for (var i = 0; i < 60; i++) {
      var bit = document.createElement("span");
      bit.className = "confetti";
      bit.style.background = colors[Math.floor(Math.random() * colors.length)];
      bit.style.left = ox + "px";
      bit.style.top = oy + "px";
      if (Math.random() > 0.5) bit.style.borderRadius = "50%";
      document.body.appendChild(bit);

      var angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.6;
      var speed = 220 + Math.random() * 360;
      var tx = Math.cos(angle) * speed;
      var ty = Math.sin(angle) * speed;

      (function (el, targetX, targetY) {
        el.animate(
          [
            { transform: "translate(0px, 0px) rotate(0deg) scale(1)", opacity: 1 },
            { transform: "translate(" + targetX + "px, " + (targetY + 280) + "px) rotate(" + (540 * (Math.random() > 0.5 ? 1 : -1)) + "deg) scale(0.5)", opacity: 0 }
          ],
          { duration: 1100 + Math.random() * 600, easing: "cubic-bezier(.15,.6,.35,1)" }
        ).onfinish = function () { el.remove(); };
      })(bit, tx, ty);
    }
  }

  // ─── ENSURE ROBOT DOM ───
  function ensureAuthModalDOM() {
    var existing = document.getElementById("devAuthBackdrop");
    if (existing) return existing;

    var container = document.createElement("div");
    container.id = "devAuthBackdrop";
    container.className = "dev-auth-backdrop";
    container.innerHTML = [
      '<main class="stage" id="stage">',
      '  <!-- ROBOT VOLT -->',
      '  <div class="robot" id="robot" data-mood="idle">',
      '    <div class="bubble" id="bubble" role="status" aria-live="polite">',
      '      <span id="bubbleText">Halo! Saya Volt, penjaga portal admin.</span>',
      '    </div>',
      '    <div class="antenna" aria-hidden="true">',
      '      <span class="antenna-rod"></span>',
      '      <span class="antenna-tip"></span>',
      '    </div>',
      '    <div class="head3d" id="head3d" aria-hidden="true">',
      '      <div class="head" id="head">',
      '        <span class="ear ear--l"></span>',
      '        <span class="ear ear--r"></span>',
      '        <!-- Front Face -->',
      '        <div class="face face--front">',
      '          <div class="visor">',
      '            <div class="eyes" id="eyes">',
      '              <span class="eye eye--l"></span>',
      '              <span class="eye eye--r"></span>',
      '            </div>',
      '            <span class="cheek cheek--l"></span>',
      '            <span class="cheek cheek--r"></span>',
      '            <span class="mouth"></span>',
      '          </div>',
      '        </div>',
      '        <!-- Back Face / Password Meter -->',
      '        <div class="face face--back">',
      '          <div class="panel">',
      '            <span class="panel-lights"><i></i><i></i><i></i></span>',
      '            <div class="meter" id="meter">',
      '              <i></i><i></i><i></i><i></i>',
      '            </div>',
      '            <p class="panel-label" id="panelLabel">NOT LOOKING</p>',
      '          </div>',
      '        </div>',
      '      </div>',
      '    </div>',
      '  </div>',
      '  <!-- CARD FORM -->',
      '  <form class="card" id="devLoginForm" novalidate>',
      '    <span class="hand hand--l" aria-hidden="true"></span>',
      '    <span class="hand hand--r" aria-hidden="true"></span>',
      '    <h1 class="title" id="formTitle">Admin RSUD HBK</h1>',
      '    <!-- STEP 1: USER & PASS -->',
      '    <div id="step1Fields">',
      '      <div class="field" data-input-target="devAuthUser">',
      '        <svg class="field-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12a4.5 4.5 0 1 0-4.5-4.5A4.5 4.5 0 0 0 12 12Zm0 2c-3.9 0-8 2-8 5v1.5h16V19c0-3-4.1-5-8-5Z"/></svg>',
      '        <input id="devAuthUser" name="username" type="text" placeholder="Username" autocomplete="username" spellcheck="false">',
      '      </div>',
      '      <div class="field" data-input-target="devAuthPass">',
      '        <svg class="field-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5Zm-3 8V7a3 3 0 0 1 6 0v3H9Zm3 4a2 2 0 0 1 1 3.7V19h-2v-1.3a2 2 0 0 1 1-3.7Z"/></svg>',
      '        <input id="devAuthPass" name="password" type="password" placeholder="Password" autocomplete="current-password" spellcheck="false">',
      '        <button class="peek" id="togglePass" type="button" aria-label="Show password">',
      '          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5c-5 0-9.3 3.1-11 7.5C2.7 16.9 7 20 12 20s9.3-3.1 11-7.5C21.3 8.1 17 5 12 5Zm0 12.5a5 5 0 1 1 5-5 5 5 0 0 1-5 5Zm0-8a3 3 0 1 0 3 3 3 3 0 0 0-3-3Z"/></svg>',
      '        </button>',
      '      </div>',
      '    </div>',
      '    <!-- STEP 2: OTP FIELD -->',
      '    <div id="step2Fields" style="display: none;">',
      '      <div class="otp-box-field" data-input-target="devAuthTotp">',
      '        <input id="devAuthTotp" name="totp" type="tel" maxlength="6" placeholder="000000" inputmode="numeric" pattern="[0-9]*" autocomplete="one-time-code">',
      '      </div>',
      '    </div>',
      '    <button class="btn" id="loginBtn" type="submit">',
      '      <span class="btn-bolt" aria-hidden="true">⚡</span>',
      '      <span class="btn-label" id="btnLabel">VERIFIKASI & MASUK</span>',
      '    </button>',
      '    <button type="button" class="btn-secondary-link" id="btnDevCancelLogin">Kembali ke Peta Publik</button>',
      '    <span class="foot foot--l" aria-hidden="true"></span>',
      '    <span class="foot foot--r" aria-hidden="true"></span>',
      '  </form>',
      '</main>'
    ].join("");

    document.body.appendChild(container);
    initRobotInteractions(container);
    return container;
  }

  function initRobotInteractions(container) {
    if (robotInitialized) return;
    robotInitialized = true;

    var nameI = document.getElementById("devAuthUser");
    var passI = document.getElementById("devAuthPass");
    var totpI = document.getElementById("devAuthTotp");
    var peekBtn = document.getElementById("togglePass");
    var btn = document.getElementById("loginBtn");
    var btnCancel = document.getElementById("btnDevCancelLogin");
    var form = document.getElementById("devLoginForm");
    var meter = document.getElementById("meter");
    var panelLabel = document.getElementById("panelLabel");

    // Prevent any click/mouse/touch event inside modal from bubbling to Leaflet map / document
    var stopEvents = ["click", "mousedown", "mouseup", "pointerdown", "pointerup", "touchstart", "touchend"];
    stopEvents.forEach(function (evtName) {
      container.addEventListener(evtName, function (e) {
        e.stopPropagation();
      });
    });

    // Dismiss keyboard and restore size when tapping backdrop background
    container.addEventListener("click", function (e) {
      if (e.target === container || e.target.classList.contains("stage")) {
        if (document.activeElement && typeof document.activeElement.blur === "function") {
          document.activeElement.blur();
        }
        document.body.classList.remove("dev-keyboard-active");
      }
    });

    var initialViewportH = window.visualViewport ? window.visualViewport.height : window.innerHeight;

    function handleViewportResize() {
      if (window.innerWidth > 640) return;
      var curH = window.visualViewport ? window.visualViewport.height : window.innerHeight;
      if (initialViewportH - curH > 130) {
        document.body.classList.add("dev-keyboard-active");
      } else {
        document.body.classList.remove("dev-keyboard-active");
      }
    }

    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", handleViewportResize);
    } else {
      window.addEventListener("resize", handleViewportResize);
    }

    function onInputFocusMobile() {
      if (window.innerWidth <= 640) {
        document.body.classList.add("dev-keyboard-active");
      }
      var modal = document.getElementById("devAuthBackdrop");
      if (modal) {
        modal.scrollTo({ top: 0, behavior: "smooth" });
      }
    }

    function onInputBlurMobile() {
      setTimeout(function () {
        var active = document.activeElement;
        if (!active || (active !== nameI && active !== passI && active !== totpI)) {
          document.body.classList.remove("dev-keyboard-active");
        }
      }, 100);
    }

    // Username events
    if (nameI) {
      nameI.addEventListener("focus", function () {
        onInputFocusMobile();
        turnAway(false);
        setMood("watching");
        say("Silakan masukkan username admin.");
        followTyping(nameI);
      });
      nameI.addEventListener("blur", onInputBlurMobile);
      nameI.addEventListener("input", function () {
        followTyping(nameI);
        var v = nameI.value.trim();
        if (v.length >= 2) {
          setMood("watching");
          say("Mengetik username...");
        } else if (v.length === 0) {
          say("Silakan masukkan username admin.");
        }
      });
    }

    // Password events - Robot turns away for privacy!
    if (passI) {
      passI.addEventListener("focus", function () {
        onInputFocusMobile();
        setMood("shy");
        turnAway(true);
        look(0, 0);
        tilt(0, 0);
        say("Password rahasia? Saya tutup muka ya!");
        if (panelLabel) panelLabel.textContent = "NOT LOOKING";
      });

      passI.addEventListener("blur", function (e) {
        onInputBlurMobile();
        if (e.relatedTarget === peekBtn) return;
        turnAway(false);
      });

      passI.addEventListener("input", function () {
        var v = passI.value;
        var score = 0;
        if (v.length >= 6) score++;
        if (/[a-zA-Z]/.test(v) && /\d/.test(v)) score++;
        if (v.length >= 8) score++;
        if (/[^a-zA-Z0-9]/.test(v)) score++;
        if (v.length > 0 && score === 0) score = 1;

        if (meter) {
          meter.dataset.lvl = score;
          var meterBars = meter.children;
          for (var i = 0; i < meterBars.length; i++) {
            meterBars[i].classList.toggle("on", i < score);
          }
        }
        if (panelLabel) {
          panelLabel.textContent = v.length === 0 ? "NOT LOOKING" : ["NOT LOOKING", "SHORT", "MEDIUM", "STRONG", "SECURE"][score];
        }
      });
    }

    // Toggle password peek
    if (peekBtn && passI) {
      peekBtn.addEventListener("click", function () {
        var show = passI.type === "password";
        passI.type = show ? "text" : "password";
        peekBtn.setAttribute("aria-pressed", String(show));
        if (show) say("Diintip? Untung saya hadap belakang!");
        passI.focus();
      });
    }

    // OTP Input events
    if (totpI) {
      totpI.addEventListener("focus", function () {
        onInputFocusMobile();
        turnAway(false);
        setMood("excited");
        say("Buka Google Authenticator di HP Anda!");
      });
      totpI.addEventListener("blur", onInputBlurMobile);
      totpI.addEventListener("input", function () {
        if (totpI.value.length === 6) {
          setMood("happy");
          say("6 digit lengkap! Klik tombol sekarang!");
        }
      });
    }

    // Button interactions
    if (btn) {
      btn.addEventListener("mouseenter", function () { hype(true); });
      btn.addEventListener("mouseleave", function () { hype(false); });
      btn.addEventListener("focus", function () { hype(true); });
      btn.addEventListener("blur", function () { hype(false); });

      var pressTimer;
      btn.addEventListener("pointerdown", function () {
        clearTimeout(pressTimer);
        var robot = document.getElementById("robot");
        if (robot) {
          robot.classList.add("is-pressed");
          robot.dataset.mood = "pressed";
        }
        say("Memproses akses...");
      });

      var releasePress = function () {
        clearTimeout(pressTimer);
        pressTimer = setTimeout(function () {
          var robot = document.getElementById("robot");
          if (robot) {
            robot.classList.remove("is-pressed");
            if (robot.dataset.mood === "pressed") {
              robot.dataset.mood = done ? "success" : "excited";
            }
          }
        }, 300);
      };

      btn.addEventListener("pointerup", releasePress);
      btn.addEventListener("pointercancel", releasePress);
      btn.addEventListener("pointerleave", function () {
        var robot = document.getElementById("robot");
        if (robot && robot.classList.contains("is-pressed")) releasePress();
      });
    }

    // Cancel Button
    if (btnCancel) {
      btnCancel.addEventListener("click", function () {
        hideLoginModal();
        var url = new URL(window.location.href);
        url.searchParams.delete("dev");
        url.searchParams.delete("admin");
        var cleanPath = url.pathname === "/admin" || url.pathname === "/portal-admin" ? "/" : url.pathname;
        window.history.replaceState({}, "", cleanPath + (url.search ? url.search : "") + url.hash);
      });
    }

    // Form Submit
    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        handleFormSubmit();
      });
    }

    // Blinking animation loop
    (function blinkLoop() {
      setTimeout(function () {
        var robot = document.getElementById("robot");
        var eyes = document.getElementById("eyes");
        if (robot && eyes && robot.dataset.mood !== "success" && !robot.classList.contains("is-turned")) {
          eyes.classList.add("blink");
          setTimeout(function () { eyes.classList.remove("blink"); }, 150);
        }
        blinkLoop();
      }, 2600 + Math.random() * 2600);
    })();

    // Mouse tracking look
    var rafPending = false;
    document.addEventListener("mousemove", function (e) {
      var active = document.activeElement;
      if (done || (active && active.tagName === "INPUT")) return;
      if (rafPending) return;
      rafPending = true;
      requestAnimationFrame(function () {
        rafPending = false;
        var robot = document.getElementById("robot");
        if (!robot) return;
        var rect = robot.getBoundingClientRect();
        var cx = rect.left + rect.width / 2;
        var cy = rect.top + rect.height / 2;
        var dx = Math.max(-1, Math.min(1, (e.clientX - cx) / 260));
        var dy = Math.max(-1, Math.min(1, (e.clientY - cy) / 260));
        look(dx * 7, dy * 6);
        if (!robot.classList.contains("is-turned")) tilt(dx * 12, -dy * 9);
      });
    });
  }

  function shakeCard() {
    var form = document.getElementById("devLoginForm");
    if (form) {
      form.classList.remove("shake");
      void form.offsetWidth;
      form.classList.add("shake");
    }
  }

  function switchToStep2() {
    var step1 = document.getElementById("step1Fields");
    var step2 = document.getElementById("step2Fields");
    var formTitle = document.getElementById("formTitle");
    var btnLabel = document.getElementById("btnLabel");
    var btnCancel = document.getElementById("btnDevCancelLogin");
    var totpI = document.getElementById("devAuthTotp");

    turnAway(false);
    setMood("excited");
    say("Buka Google Authenticator di HP Anda!");

    if (step1) step1.style.display = "none";
    if (step2) step2.style.display = "block";
    if (btnCancel) btnCancel.style.display = "none";
    if (formTitle) formTitle.textContent = "Google Authenticator";
    if (btnLabel) btnLabel.textContent = "VERIFIKASI OTP ➔";
    if (totpI) {
      totpI.value = "";
      totpI.focus();
    }
  }

  function handleFormSubmit() {
    var step1 = document.getElementById("step1Fields");
    var step2 = document.getElementById("step2Fields");
    var isStep2 = step2 && step2.style.display !== "none";

    if (!isStep2) {
      // Handle Step 1 (Username & Password)
      var userI = document.getElementById("devAuthUser");
      var passI = document.getElementById("devAuthPass");
      var username = (userI ? userI.value : "").trim();
      var password = passI ? passI.value : "";
      var deviceToken = getDeviceToken();
      var deviceId = getOrCreateDeviceId();

      if (!username || !password) {
        say("Username dan password harus diisi!");
        shakeCard();
        return;
      }

      var btnLabel = document.getElementById("btnLabel");
      if (btnLabel) btnLabel.textContent = "MEMERIKSA...";

      fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username,
          password: password,
          deviceToken: deviceToken,
          deviceId: deviceId
        })
      })
        .then(function (res) { return res.json().then(function (d) { return { status: res.status, data: d }; }); })
        .then(function (resObj) {
          if (resObj.status === 200) {
            // Case A: Trusted device -> OTP is skipped!
            if (resObj.data.requireTotp === false && resObj.data.token) {
              setStoredSession(resObj.data.token, resObj.data.username || username);
              setPreAuthToken("");
              done = true;
              turnAway(false);
              setMood("success");
              say("Perangkat tepercaya terverifikasi! Selamat datang, Admin!");
              var btn = document.getElementById("loginBtn");
              if (btn) btn.classList.add("is-success");
              if (btnLabel) btnLabel.textContent = "ACCESS GRANTED ✓";
              look(0, 0);
              tilt(0, 0);

              var robot = document.getElementById("robot");
              if (robot) {
                robot.classList.add("is-spinning");
                setTimeout(function () { robot.classList.remove("is-spinning"); }, 950);
              }
              confettiEffect();

              setTimeout(function () {
                hideLoginModal();
                if (typeof onAuthSuccessCallback === "function") {
                  onAuthSuccessCallback();
                }
              }, 1400);
              return;
            }

            // Case B: New/untrusted device -> Require Step 2 OTP
            if (resObj.data.requireTotp && resObj.data.preAuthToken) {
              if (btnLabel) btnLabel.textContent = "VERIFIKASI OTP ➔";
              preAuthChallengeToken = resObj.data.preAuthToken;
              setPreAuthToken(preAuthChallengeToken);
              switchToStep2();
              say("Perangkat baru terdeteksi. Buka Google Authenticator di HP Anda!");
              return;
            }
          }

          // Case C: Login failed
          if (btnLabel) btnLabel.textContent = "VERIFIKASI & MASUK";
          shakeCard();
          turnAway(false);
          setMood("watching");
          say(resObj.data.error || "Password atau username salah!");
        })
        .catch(function () {
          if (btnLabel) btnLabel.textContent = "VERIFIKASI & MASUK";
          // Local development / static preview fallback
          if (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1" || window.location.protocol === "file:") {
            if (password === "admin123" && username === "rsudhbk") {
              // If device was already trusted locally
              if (getDeviceToken()) {
                setStoredSession("local_dev_token_" + Date.now(), username);
                setPreAuthToken("");
                done = true;
                setMood("success");
                say("Perangkat tepercaya! Selamat datang!");
                var btn = document.getElementById("loginBtn");
                if (btn) btn.classList.add("is-success");
                if (btnLabel) btnLabel.textContent = "ACCESS GRANTED ✓";
                confettiEffect();
                setTimeout(function () {
                  hideLoginModal();
                  if (typeof onAuthSuccessCallback === "function") onAuthSuccessCallback();
                }, 1200);
                return;
              }

              // First time -> require OTP once
              preAuthChallengeToken = "local_dev_preauth_token";
              setPreAuthToken(preAuthChallengeToken);
              switchToStep2();
              return;
            } else {
              shakeCard();
              say("Username atau password salah!");
              return;
            }
          }
          shakeCard();
          say("Koneksi gagal ke server autentikasi!");
        });
    } else {
      // Handle Step 2 (Google Authenticator TOTP)
      var totpI = document.getElementById("devAuthTotp");
      var totpCode = (totpI ? totpI.value : "").trim().replace(/\s+/g, "");
      var deviceId = getOrCreateDeviceId();

      if (!totpCode || totpCode.length !== 6) {
        shakeCard();
        say("Masukkan 6 digit angka kode OTP!");
        return;
      }

      var btn = document.getElementById("loginBtn");
      var btnLabel = document.getElementById("btnLabel");
      if (btnLabel) btnLabel.textContent = "MEMVALIDASI OTP...";

      fetch("/api/auth/verify-totp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          preAuthToken: preAuthChallengeToken || getPreAuthToken(),
          totpCode: totpCode,
          deviceId: deviceId
        })
      })
        .then(function (res) { return res.json().then(function (d) { return { status: res.status, data: d }; }); })
        .then(function (resObj) {
          if (resObj.status === 200 && resObj.data.authenticated && resObj.data.token) {
            setStoredSession(resObj.data.token, resObj.data.username || "rsudhbk");
            // Save device trust token so subsequent logins on this device won't need OTP anymore
            if (resObj.data.deviceToken) {
              setDeviceToken(resObj.data.deviceToken);
            }
            setPreAuthToken("");
            done = true;
            turnAway(false);
            setMood("success");
            say("Perangkat Terdaftar & Sesi Aktif 1 Hari! Selamat datang!");
            if (btn) btn.classList.add("is-success");
            if (btnLabel) btnLabel.textContent = "ACCESS GRANTED ✓";
            look(0, 0);
            tilt(0, 0);

            var robot = document.getElementById("robot");
            if (robot) {
              robot.classList.add("is-spinning");
              setTimeout(function () { robot.classList.remove("is-spinning"); }, 950);
            }
            confettiEffect();

            setTimeout(function () {
              hideLoginModal();
              if (typeof onAuthSuccessCallback === "function") {
                onAuthSuccessCallback();
              }
            }, 1600);
          } else {
            if (btnLabel) btnLabel.textContent = "VERIFIKASI & MASUK";
            shakeCard();
            say(resObj.data.error || "Kode OTP tidak valid!");
          }
        })
        .catch(function () {
          if (btnLabel) btnLabel.textContent = "VERIFIKASI & MASUK";
          if (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1" || window.location.protocol === "file:") {
            setStoredSession("local_dev_token_" + Date.now(), "rsudhbk");
            setDeviceToken("local_device_trust_token");
            setPreAuthToken("");
            done = true;
            setMood("success");
            say("Perangkat Tepercaya Terdaftar! Selamat datang!");
            if (btn) btn.classList.add("is-success");
            if (btnLabel) btnLabel.textContent = "ACCESS GRANTED ✓";
            confettiEffect();
            setTimeout(function () {
              hideLoginModal();
              if (typeof onAuthSuccessCallback === "function") onAuthSuccessCallback();
            }, 1200);
            return;
          }
          shakeCard();
          say("Gagal memvalidasi OTP!");
        });
    }
  }

  function showLoginModal(onSuccess) {
    onAuthSuccessCallback = onSuccess;
    done = false;
    var modal = ensureAuthModalDOM();
    if (modal.classList.contains("active")) {
      return;
    }
    var step1 = document.getElementById("step1Fields");
    var step2 = document.getElementById("step2Fields");
    var formTitle = document.getElementById("formTitle");
    var btnLabel = document.getElementById("btnLabel");
    var btnCancel = document.getElementById("btnDevCancelLogin");
    var btn = document.getElementById("loginBtn");
    if (btn) btn.classList.remove("is-success");

    var savedPreAuth = getPreAuthToken();
    if (savedPreAuth) {
      preAuthChallengeToken = savedPreAuth;
      switchToStep2();
    } else {
      if (step1) step1.style.display = "block";
      if (step2) step2.style.display = "none";
      if (btnCancel) btnCancel.style.display = "block";
      if (formTitle) formTitle.textContent = "Admin RSUD HBK";
      if (btnLabel) btnLabel.textContent = "VERIFIKASI & MASUK";
      setMood("idle");
      say("Halo! Masukkan kredensial admin RSUD.");
    }

    modal.classList.add("active");
    if (document.body) document.body.classList.add("dev-auth-modal-open");
  }

  function hideLoginModal() {
    setPreAuthToken("");
    var modal = document.getElementById("devAuthBackdrop");
    if (modal) modal.classList.remove("active");
    if (document.body) document.body.classList.remove("dev-auth-modal-open");
  }

  function logout() {
    setStoredSession(null);
    setPreAuthToken("");
    if (document.body) document.body.classList.remove("dev-auth-modal-open");
    var url = new URL(window.location.href);
    url.searchParams.delete("dev");
    url.searchParams.delete("admin");
    var cleanPath = url.pathname === "/admin" || url.pathname === "/portal-admin" ? "/" : url.pathname;
    window.location.href = cleanPath + (url.search ? url.search : "");
  }

  // Exposed API
  window.DevAuth = {
    checkSession: checkSession,
    showLoginModal: showLoginModal,
    hideLoginModal: hideLoginModal,
    logout: logout,
    getToken: getStoredToken,
    getDeviceToken: getDeviceToken,
    getDeviceId: getOrCreateDeviceId
  };

})(typeof window !== "undefined" ? window : this);
