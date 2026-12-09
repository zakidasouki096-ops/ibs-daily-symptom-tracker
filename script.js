(function () {
  "use strict";

  var root = document.documentElement;
  var header = document.querySelector("[data-header]");
  var dialog = document.getElementById("checkout");
  var lastFocused = null;
  var copyTimer = null;

  /* Sticky header state */
  if (header) {
    var updateHeader = function () {
      header.classList.toggle("is-scrolled", window.scrollY > 8);
    };

    updateHeader();
    window.addEventListener("scroll", updateHeader, { passive: true });
  }

  /* Gentle scroll reveals */
  var revealItems = Array.prototype.slice.call(document.querySelectorAll("[data-reveal]"));
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (revealItems.length) {
    if (reduceMotion || !("IntersectionObserver" in window)) {
      revealItems.forEach(function (element) {
        element.classList.add("is-visible");
      });
    } else {
      var revealObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
      );

      revealItems.forEach(function (element) {
        revealObserver.observe(element);
      });
    }
  }

  root.classList.add("reveal-init");

  /* Checkout dialog */
  if (dialog && typeof dialog.showModal === "function") {
    var openButtons = Array.prototype.slice.call(document.querySelectorAll("[data-checkout]"));
    var closeButton = dialog.querySelector("[data-close-checkout]");
    var card = dialog.querySelector(".checkout-card");

    var openDialog = function (event) {
      if (event) {
        event.preventDefault();
      }

      if (dialog.open) {
        return;
      }

      lastFocused = document.activeElement;
      dialog.showModal();
      root.classList.add("modal-open");

      if (card) {
        card.scrollTop = 0;
      }

      if (closeButton) {
        closeButton.focus();
      }
    };

    var closeDialog = function () {
      if (dialog.open) {
        dialog.close();
      }
    };

    var cleanup = function () {
      root.classList.remove("modal-open");

      if (window.location.hash === "#buy") {
        history.replaceState(null, "", window.location.pathname + window.location.search);
      }

      if (lastFocused && typeof lastFocused.focus === "function") {
        lastFocused.focus({ preventScroll: true });
      }
    };

    openButtons.forEach(function (button) {
      button.setAttribute("aria-haspopup", "dialog");
      button.addEventListener("click", openDialog);
    });

    if (closeButton) {
      closeButton.addEventListener("click", closeDialog);
    }

    dialog.addEventListener("click", function (event) {
      if (event.target !== dialog) {
        return;
      }

      var rect = dialog.getBoundingClientRect();
      var clickedOutside =
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom;

      if (clickedOutside) {
        closeDialog();
      }
    });

    dialog.addEventListener("close", cleanup);

    window.addEventListener("hashchange", function () {
      if (window.location.hash === "#buy" && !dialog.open) {
        openDialog();
      } else if (window.location.hash !== "#buy" && dialog.open) {
        closeDialog();
      }
    });

    if (window.location.hash === "#buy") {
      openDialog();
    }

    /* Copy the wallet address */
    var address = document.getElementById("wallet-address");
    var copyButton = dialog.querySelector("[data-copy-address]");
    var copyLabel = dialog.querySelector("[data-copy-label]");
    var copyStatus = dialog.querySelector("[data-copy-status]");
    var originalCopyLabel = copyLabel ? copyLabel.textContent : "Copy address";

    var resetCopyFeedback = function () {
      if (copyLabel) {
        copyLabel.textContent = originalCopyLabel;
      }
      if (copyStatus) {
        copyStatus.textContent = "";
      }
    };

    var showCopyFeedback = function (message, copied) {
      if (copyLabel) {
        copyLabel.textContent = copied ? "Copied" : "Select & copy";
      }
      if (copyStatus) {
        copyStatus.textContent = message;
      }

      if (copyTimer) {
        window.clearTimeout(copyTimer);
      }

      copyTimer = window.setTimeout(resetCopyFeedback, 3200);
    };

    var selectAddress = function () {
      if (!address) {
        return false;
      }

      try {
        var range = document.createRange();
        range.selectNodeContents(address);
        var selection = window.getSelection();

        if (!selection) {
          return false;
        }

        selection.removeAllRanges();
        selection.addRange(range);
        return true;
      } catch (error) {
        return false;
      }
    };

    var fallbackCopy = function () {
      if (!selectAddress()) {
        return false;
      }

      try {
        return document.execCommand("copy");
      } catch (error) {
        return false;
      }
    };

    if (copyButton && address) {
      copyButton.addEventListener("click", function () {
        var text = address.textContent.trim();

        if (navigator.clipboard && window.isSecureContext) {
          navigator.clipboard
            .writeText(text)
            .then(function () {
              showCopyFeedback("Address copied to your clipboard.", true);
            })
            .catch(function () {
              if (fallbackCopy()) {
                showCopyFeedback("Address copied to your clipboard.", true);
              } else {
                showCopyFeedback("Address selected. Press Ctrl or Cmd + C to copy.", false);
              }
            });
        } else if (fallbackCopy()) {
          showCopyFeedback("Address copied to your clipboard.", true);
        } else {
          showCopyFeedback("Address selected. Press Ctrl or Cmd + C to copy.", false);
        }
      });
    }
  }
})();
