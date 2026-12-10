(() => {
    "use strict";

    /* ================================
       HELPERS
    ================================ */
    const $ = (selector, root = document) => root.querySelector(selector);
    const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

    const prefersReducedMotion =
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const smoothScroll = (element) =>
        element?.scrollIntoView({
            behavior: prefersReducedMotion ? "auto" : "smooth",
            block: "start"
        });


    /* ================================
       ELEMENTS
    ================================ */
    const idCard = $("#idCard");
    const idFront = $("#idFront");
    const idBack = $("#idBack");

    const navToggle = $("#navToggle");
    const navLinksList = $("#navLinks");
    const dropdown = $(".dropdown");
    const requirementsToggle = $("#requirementsToggle");
    const requirementsMenu = $("#requirementsMenu");

    const requirementsSection = $("#requirements");
    const folderContainer = $("#folderContainer");
    const display = $("#requirementDisplay");
    const toolbar = $("#requirementToolbar");
    const backButton = $("#backButton");

    // id -> content element, e.g. "fproj" -> <div id="fproj">
    const contents = new Map(
        $$(".requirement-content").map((el) => [el.id, el])
    );

    let activeRequirement = null;
    let lastFolderButton = null;


    /* ================================
       ID CARD
    ================================ */
    function setFlipped(flipped) {
        idCard.classList.toggle("flipped", flipped);

        // the hidden side should not be reachable by keyboard / screen readers
        idFront.inert = flipped;
        idBack.inert = !flipped;
    }

    if (idCard) {
        setFlipped(false);

        idCard.addEventListener("click", (event) => {
            // links on the back of the card should work without flipping it
            if (event.target.closest("a")) return;

            setFlipped(!idCard.classList.contains("flipped"));
        });

        idCard.addEventListener("keydown", (event) => {
            if (event.target !== idCard) return;

            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                setFlipped(!idCard.classList.contains("flipped"));
            }
        });
    }

    /* Scale the card down on small screens so it never overflows. */
    function fitIdCard() {
        const available = document.documentElement.clientWidth * 0.9;
        const scale = Math.min(1, available / 900);

        document.documentElement.style.setProperty("--card-scale", scale.toFixed(3));
    }

    let resizeFrame = null;

    window.addEventListener("resize", () => {
        cancelAnimationFrame(resizeFrame);
        resizeFrame = requestAnimationFrame(fitIdCard);
    });

    fitIdCard();


    /* ================================
       NAVIGATION
    ================================ */
    function setMobileMenu(open) {
        navLinksList.classList.toggle("open", open);
        navToggle.setAttribute("aria-expanded", String(open));
    }

    function setDropdown(open) {
        dropdown.classList.toggle("open", open);
        requirementsToggle.setAttribute("aria-expanded", String(open));
    }

    navToggle?.addEventListener("click", () => {
        setMobileMenu(!navLinksList.classList.contains("open"));
    });

    /* Highlight the nav link of the section currently in view. */
    const navAnchors = $$('.nav-links > li > a[href^="#"]');

    const sectionObserver = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;

                navAnchors.forEach((link) => {
                    link.classList.toggle(
                        "active",
                        link.getAttribute("href") === `#${entry.target.id}`
                    );
                });
            });
        },
        { rootMargin: "-45% 0px -50% 0px" }
    );

    ["home", "about", "requirements", "education"].forEach((id) => {
        const section = document.getElementById(id);
        if (section) sectionObserver.observe(section);
    });

    /* CONTACT in the navigation flips the ID card to its back. */
    $('a[href="#contact"]')?.addEventListener("click", (event) => {
        event.preventDefault();

        setFlipped(true);
        setMobileMenu(false);
        smoothScroll($("#home"));
    });

    /* Other normal links close the mobile menu. */
    navAnchors.forEach((link) => {
        if (link === requirementsToggle) return;
        if (link.getAttribute("href") === "#contact") return;

        link.addEventListener("click", () => setMobileMenu(false));
    });


    /* ================================
       COURSE REQUIREMENTS
    ================================ */
    function openRequirement(id) {
        const target = contents.get(id);
        if (!target) return;

        contents.forEach((content) => {
            content.hidden = content !== target;
        });

        folderContainer.hidden = true;
        display.hidden = false;
        toolbar.hidden = false;

        activeRequirement = id;
        lastFolderButton = $(`.folder-item[data-section="${id}"]`, folderContainer);

        smoothScroll(requirementsSection);
        backButton.focus({ preventScroll: true });
    }

    function closeRequirement() {
        if (!activeRequirement) return;

        contents.forEach((content) => {
            content.hidden = true;
        });

        display.hidden = true;
        toolbar.hidden = true;
        folderContainer.hidden = false;

        activeRequirement = null;

        smoothScroll(requirementsSection);
        lastFolderButton?.focus({ preventScroll: true });
    }

    /* Show how many files each folder holds. */
    $$(".folder-item", folderContainer).forEach((folder) => {
        const count = $$(".requirement-card", contents.get(folder.dataset.section) ?? document.createElement("div")).length;
        const label = $(".folder-count", folder);

        if (label && count) {
            label.textContent = `${count} ${count === 1 ? "ITEM" : "ITEMS"}`;
        }
    });

    /* Clicking a folder. */
    folderContainer?.addEventListener("click", (event) => {
        const folder = event.target.closest(".folder-item");
        if (folder) openRequirement(folder.dataset.section);
    });

    /* Back button. */
    backButton?.addEventListener("click", closeRequirement);

    /* COURSE REQUIREMENTS in the navigation. */
    requirementsToggle?.addEventListener("click", (event) => {
        event.preventDefault();

        // while a folder is open, this returns to the folders
        if (activeRequirement) {
            closeRequirement();
            setDropdown(false);
            return;
        }

        setDropdown(!dropdown.classList.contains("open"));
    });

    /* Dropdown links open their folder directly. */
    requirementsMenu?.addEventListener("click", (event) => {
        const link = event.target.closest("a[data-section]");
        if (!link) return;

        event.preventDefault();

        openRequirement(link.dataset.section);
        setDropdown(false);
        setMobileMenu(false);
    });

    /* Placeholder links (href="#") should not jump to the top. */
    requirementsSection?.addEventListener("click", (event) => {
        const link = event.target.closest('a[href="#"], a[aria-disabled="true"]');
        if (link) event.preventDefault();
    });


    /* ================================
       GLOBAL CLOSING BEHAVIOUR
    ================================ */
    document.addEventListener("click", (event) => {
        if (dropdown && !dropdown.contains(event.target)) {
            setDropdown(false);
        }
    });

    document.addEventListener("keydown", (event) => {
        if (event.key !== "Escape") return;

        if (dropdown.classList.contains("open")) {
            setDropdown(false);
            requirementsToggle.focus();
        } else if (navLinksList.classList.contains("open")) {
            setMobileMenu(false);
            navToggle.focus();
        } else {
            closeRequirement();
        }
    });
})();
