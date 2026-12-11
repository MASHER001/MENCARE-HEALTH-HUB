/* =========================================================
   MENCARE HEALTH HUB
   ADMIN DASHBOARD JAVASCRIPT
========================================================= */


document.addEventListener(
    "DOMContentLoaded",
    () => {


        /* =================================================
           ELEMENTS
        ================================================== */

        const adminMenuToggle =
            document.getElementById(
                "adminMenuToggle"
            );


        const adminSidebar =
            document.getElementById(
                "adminSidebar"
            );


        const logoutButton =
            document.getElementById(
                "logoutButton"
            );


        const currentDate =
            document.getElementById(
                "currentDate"
            );


        /* =================================================
           DISPLAY CURRENT DATE
        ================================================== */

        if (currentDate) {

            const today =
                new Date();


            const dateText =
                today.toLocaleDateString(
                    "en-KE",
                    {
                        weekday: "long",
                        day: "numeric",
                        month: "long",
                        year: "numeric"
                    }
                );


            currentDate.textContent =
                dateText;

        }


        /* =================================================
           MOBILE SIDEBAR
        ================================================== */

        if (
            adminMenuToggle &&
            adminSidebar
        ) {

            adminMenuToggle.addEventListener(
                "click",
                () => {

                    const isOpen =
                        adminSidebar.classList.toggle(
                            "open"
                        );


                    adminMenuToggle.setAttribute(
                        "aria-expanded",
                        isOpen
                    );

                }
            );

        }


        /* =================================================
           CLOSE MOBILE SIDEBAR
        ================================================== */

        if (adminSidebar) {

            const sidebarLinks =
                adminSidebar.querySelectorAll(
                    ".admin-nav-link"
                );


            sidebarLinks.forEach(
                link => {

                    link.addEventListener(
                        "click",
                        () => {

                            if (
                                window.innerWidth <= 900
                            ) {

                                adminSidebar.classList.remove(
                                    "open"
                                );


                                if (
                                    adminMenuToggle
                                ) {

                                    adminMenuToggle.setAttribute(
                                        "aria-expanded",
                                        "false"
                                    );

                                }

                            }

                        }
                    );

                }
            );

        }


        /* =================================================
           LOGOUT
        ================================================== */

        if (logoutButton) {

            logoutButton.addEventListener(
                "click",
                async () => {

                    const confirmed =
                        window.confirm(
                            "Are you sure you want to log out?"
                        );


                    if (!confirmed) {
                        return;
                    }


                    await window.MenCareAdminAuth.logoutAndRedirect();

                }
            );

        }


        /* =================================================
           UPDATE STATISTICS
        ================================================== */

        function updateStatistics(
            stats
        ) {

            const elements = {

                categories:
                    document.getElementById(
                        "totalCategories"
                    ),

                conditions:
                    document.getElementById(
                        "totalConditions"
                    ),

                symptoms:
                    document.getElementById(
                        "totalSymptoms"
                    ),

                facilities:
                    document.getElementById(
                        "totalFacilities"
                    ),

                healthFacts:
                    document.getElementById(
                        "totalHealthFacts"
                    ),

                myths:
                    document.getElementById(
                        "totalMyths"
                    )

            };


            Object.keys(elements).forEach(key => {
                if (elements[key]) elements[key].textContent = stats[key];
            });

        }

        document.addEventListener("menCareAdminReady", async () => {
            const endpoints = {
                categories: "/categories?limit=200",
                conditions: "/conditions?limit=200",
                symptoms: "/symptoms?limit=200",
                facilities: "/facilities?limit=200",
                healthFacts: "/health-facts?limit=200",
                myths: "/myth-facts?limit=200"
            };
            const status = document.getElementById("dashboardStatsStatus");
            const stats = {};
            const unavailable = [];
            const can = window.MenCareAdminAuth.can;
            const contentKeys = ["categories", "conditions", "symptoms", "healthFacts", "myths"];
            contentKeys.forEach(key => {
                const card = document.querySelector(`.stat-${({ healthFacts: "facts" })[key] || key}`)?.closest(".stat-card");
                if (card && !can("content:read")) card.hidden = true;
            });
            const facilityCard = document.querySelector(".stat-facilities")?.closest(".stat-card");
            if (facilityCard && !can("facilities:read")) facilityCard.hidden = true;

            await Promise.all(Object.entries(endpoints).filter(([key]) =>
                key === "facilities" ? can("facilities:read") : can("content:read")
            ).map(async ([key, path]) => {
                try {
                    const records = await window.MenCareAdminAuth.request(path);
                    if (!Array.isArray(records)) throw new Error("The API response was not a list.");
                    stats[key] = records.length;
                } catch (error) {
                    stats[key] = "—";
                    unavailable.push(`${key}: ${error.message}`);
                }
            }));

            updateStatistics(stats);
            if (status) {
                status.className = unavailable.length ? "content-error" : "content-status";
                status.textContent = unavailable.length
                    ? `Some dashboard totals are unavailable. ${unavailable.join(" ")}`
                    : "Dashboard totals are current.";
            }
        });

    }
);
