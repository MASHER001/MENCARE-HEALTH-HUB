document.addEventListener("DOMContentLoaded", () => {

    console.log("MenCare admin-login.js loaded");


    /* =================================
       ELEMENTS
    ================================== */

    const loginForm =
        document.getElementById("adminLoginForm");

    const emailInput =
        document.getElementById("adminEmail");

    const passwordInput =
        document.getElementById("adminPassword");

    const passwordToggle =
        document.getElementById("passwordToggle");

    const submitButton =
        document.getElementById("loginSubmitBtn");

    const buttonText =
        document.getElementById("loginButtonText");

    const spinner =
        document.getElementById("loginSpinner");

    const loginAlert =
        document.getElementById("loginAlert");

    const loginAlertMessage =
        document.getElementById("loginAlertMessage");

    const emailError =
        document.getElementById("emailError");

    const passwordError =
        document.getElementById("passwordError");

    const forgotPassword =
        document.getElementById("forgotPassword");


    /* =================================
       SHOW ALERT
    ================================== */

    function showAlert(message) {

        if (!loginAlert) {
            return;
        }

        loginAlertMessage.textContent =
            message;

        loginAlert.hidden = false;

        loginAlert.classList.add(
            "show"
        );

    }


    /* =================================
       HIDE ALERT
    ================================== */

    function hideAlert() {

        if (!loginAlert) {
            return;
        }

        loginAlert.hidden = true;

        loginAlert.classList.remove(
            "show"
        );

    }


    /* =================================
       CLEAR ERRORS
    ================================== */

    function clearErrors() {

        emailError.textContent = "";
        passwordError.textContent = "";

        emailInput.classList.remove(
            "input-error"
        );

        passwordInput.classList.remove(
            "input-error"
        );

    }


    /* =================================
       EMAIL VALIDATION
    ================================== */

    function isValidEmail(email) {

        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/
            .test(email);

    }


    /* =================================
       FORM VALIDATION
    ================================== */

    function validateForm() {

        clearErrors();

        let valid = true;


        const email =
            emailInput.value.trim();

        const password =
            passwordInput.value;


        /* Email */

        if (!email) {

            emailError.textContent =
                "Email address is required.";

            emailInput.classList.add(
                "input-error"
            );

            valid = false;

        } else if (!isValidEmail(email)) {

            emailError.textContent =
                "Enter a valid email address.";

            emailInput.classList.add(
                "input-error"
            );

            valid = false;
        }


        /* Password */

        if (!password) {

            passwordError.textContent =
                "Password is required.";

            passwordInput.classList.add(
                "input-error"
            );

            valid = false;

        } else if (password.length < 6) {

            passwordError.textContent =
                "Password must contain at least 6 characters.";

            passwordInput.classList.add(
                "input-error"
            );

            valid = false;
        }


        return valid;

    }


    /* =================================
       PASSWORD TOGGLE
    ================================== */

    if (passwordToggle) {

        passwordToggle.addEventListener(
            "click",
            () => {

                const showing =
                    passwordInput.type === "text";


                if (showing) {

                    passwordInput.type =
                        "password";

                    passwordToggle.textContent =
                        "Show";

                    passwordToggle.setAttribute(
                        "aria-label",
                        "Show password"
                    );

                    passwordToggle.setAttribute(
                        "aria-pressed",
                        "false"
                    );

                } else {

                    passwordInput.type =
                        "text";

                    passwordToggle.textContent =
                        "Hide";

                    passwordToggle.setAttribute(
                        "aria-label",
                        "Hide password"
                    );

                    passwordToggle.setAttribute(
                        "aria-pressed",
                        "true"
                    );

                }

            }
        );

    }


    /* =================================
       LOGIN SUBMIT
    ================================== */

    if (loginForm) {

        loginForm.addEventListener(
            "submit",
            async (event) => {

                event.preventDefault();

                hideAlert();


                /* Validate */

                if (!validateForm()) {
                    return;
                }


                const email =
                    emailInput.value.trim();

                const password =
                    passwordInput.value;


                /* Loading state */

                submitButton.disabled = true;

                buttonText.textContent =
                    "Signing in...";

                spinner.classList.add(
                    "active"
                );


                try {
                    const result = await window.MenCareApi.request(
                        "/auth/login",
                        {
                            method: "POST",
                            body: JSON.stringify({ email, password })
                        }
                    );
                    window.MenCareAdminAuth.saveSession(
                        result.access_token
                    );
                    window.location.href = "dashboard.html";
                } catch (error) {
                    submitButton.disabled = false;
                    buttonText.textContent = "Sign In";
                    spinner.classList.remove("active");
                    showAlert(error.message);
                    passwordInput.focus();
                }

            }
        );

    }


    /* =================================
       FORGOT PASSWORD
    ================================== */

    if (forgotPassword) {

        forgotPassword.addEventListener(
            "click",
            (event) => {

                event.preventDefault();

                showAlert(
                    "For password recovery, please contact your system administrator."
                );

            }
        );

    }


    /* =================================
       REMOVE ERRORS WHILE TYPING
    ================================== */

    if (emailInput) {

        emailInput.addEventListener(
            "input",
            () => {

                emailInput.classList.remove(
                    "input-error"
                );

                emailError.textContent = "";

                hideAlert();

            }
        );

    }


    if (passwordInput) {

        passwordInput.addEventListener(
            "input",
            () => {

                passwordInput.classList.remove(
                    "input-error"
                );

                passwordError.textContent = "";

                hideAlert();

            }
        );

    }


    console.log(
        "Admin login initialized successfully."
    );

});