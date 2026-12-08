const preview = document.querySelector("#workspace-preview");
const previewDetail = preview.closest("picture").querySelector("source");
const previewLink = preview.closest("a");
const previewCaption = document.querySelector("#preview-caption");
const appearances = {
  light: {
    source: "assets/xterm-workspace-light.webp",
    detail: "assets/xterm-workspace-light-detail.webp",
    alt: "A split terminal and the file explorer in xTerm v0.9.0, in Light mode.",
    caption: "xTerm v0.9.0 in Light mode — two shell panes and a file explorer.",
    label: "PAPER. ORANGE. POSSIBILITIES.",
  },
  dark: {
    source: "assets/xterm-workspace-dark.webp",
    detail: "assets/xterm-workspace-dark-detail.webp",
    alt: "A split terminal and the file explorer in xTerm v0.9.0, in Dark mode.",
    caption: "xTerm v0.9.0 in Dark mode — two shell panes and a file explorer.",
    label: "CARBON. ORANGE. POSSIBILITIES.",
  },
};

document.querySelector(".appearance-switch").hidden = false;
document.querySelectorAll("[data-appearance]").forEach((button) => {
  button.addEventListener("click", () => {
    const appearance = appearances[button.dataset.appearance];
    previewDetail.srcset = appearance.detail;
    preview.src = appearance.source;
    preview.alt = appearance.alt;
    previewLink.href = appearance.source;
    previewLink.dataset.caption = appearance.caption;
    previewCaption.textContent = appearance.label;
    document.querySelectorAll("[data-appearance]").forEach((option) => {
      option.setAttribute("aria-pressed", String(option === button));
    });
  });
});

const replayDemo = document.querySelector(".remote-demo-replay");
const demoOutput = document.querySelector(".remote-demo output");
const demoResult = demoOutput.textContent;
let demoTimer;

replayDemo.hidden = false;
replayDemo.addEventListener("click", () => {
  clearTimeout(demoTimer);
  demoOutput.toggleAttribute("data-running", true);
  demoOutput.textContent = "Running tests…";
  demoTimer = setTimeout(() => {
    demoOutput.textContent = demoResult;
    demoOutput.removeAttribute("data-running");
  }, 700);
});

const dialog = document.querySelector(".image-dialog");
const expandedImage = document.querySelector("#expanded-image");
const expandedCaption = document.querySelector("#image-dialog-caption");

if (typeof dialog.showModal === "function") {
  document.querySelectorAll("[data-zoom]").forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      expandedImage.src = link.href;
      expandedImage.alt = link.querySelector("img").alt;
      expandedCaption.textContent = link.dataset.caption;
      dialog.showModal();
      document.documentElement.classList.add("dialog-open");
    });
  });
  document
    .querySelector("#close-image")
    .addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (
      event.clientX < bounds.left ||
      event.clientX > bounds.right ||
      event.clientY < bounds.top ||
      event.clientY > bounds.bottom
    )
      dialog.close();
  });
  dialog.addEventListener("close", () =>
    document.documentElement.classList.remove("dialog-open"),
  );
}
