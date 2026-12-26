/* auth.js
   Sign up, log in, log out and the top bar. */

// Sign up form: validate, then send to PHP.
function handleSignup(event) {
    // Stop the normal form submit, which would reload the page
    event.preventDefault();
    const data = { name: fieldValue("signup-name"), email: fieldValue("signup-email"),
        address: fieldValue("signup-address"), password: fieldValue("signup-password") };
    if (!validate(data)) return;
    api("signup", data).then(function () {
        alert("Your account has been created successfully!");
        window.location.href = "../home_page/index.html";
    }).catch(showError);
}

// Login form: send email, password and account type to PHP,
// then open the page that matches the role.
function handleLogin(event) {
    event.preventDefault();
    const data = { role: fieldValue("login-role"), email: fieldValue("login-email"),
        password: fieldValue("login-password") };
    if (!validate({ email: data.email })) return;
    api("login", data).then(function (result) {
        const pages = { owner: "owner.html", delivery: "delivery.html", customer: "account.html" };
        alert("Welcome, " + result.user.name + "!");
        window.location.href = pages[result.user.role];
    }).catch(showError);
}

// Waits for any cart save to finish, then ends the session.
function logout() {
    cartSaving.then(function () { return api("logout", {}); }).then(function () {
        alert("You have logged out.");
        window.location.href = location.pathname.includes("/pages/") ? "../home_page/index.html" : "index.html";
    }).catch(showError);
}

// Changes the top bar depending on who is logged in.
function updateNav() {
    const user = getCurrentUser();
    const nav = document.querySelector("#top-nav .nav-right");
    if (user && nav) {
        nav.querySelectorAll('a[href$="log_in.html"], a[href$="sign_up.html"]').forEach(function (link) { link.remove(); });
        if (!nav.querySelector("#logout-btn, .logout-btn")) {
            nav.insertAdjacentHTML("beforeend", '<button type="button" class="btn-dark logout-btn">Log Out</button>');
        }
    }
    // The owner manages the store and has no cart
    if (user && user.role === "owner") {
        document.body.classList.add("is-owner");
        if (location.pathname.endsWith("/cart.html")) location.replace("owner.html");
    }
    document.body.classList.add("nav-ready");
}
