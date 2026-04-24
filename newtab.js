let data = JSON.parse(localStorage.getItem("gostlist")) || [];
let pendingIcon = "";
let pendingUrl = "";
let currentBoardIdx = null;
let hoverExpand = localStorage.getItem("hoverExpand") === "true";
let showSearch = localStorage.getItem("showSearch") !== "false";
let dragSearch = localStorage.getItem("dragSearch") === "true";
let dragBoards = localStorage.getItem("dragBoards") === "true";

function save() {
    localStorage.setItem("gostlist", JSON.stringify(data));
}

function getFavicon(url) {
    try {
        const domain = new URL(url).origin;
        return `https://www.google.com/s2/favicons?domain=${domain}&sz=64`;
    } catch {
        return "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><rect fill='%23666' width='24' height='24'/></svg>";
    }
}

function render() {
    const container = document.getElementById("boards");
    const searchBar = document.getElementById("searchBar");
    
    container.innerHTML = "";
    container.className = hoverExpand ? "hover-expand" : "";
    container.classList.toggle("draggable", dragBoards);
    
    searchBar.classList.toggle("hidden", !showSearch);
    searchBar.classList.toggle("draggable", dragSearch);
    
    data.forEach((board, i) => {
        const div = document.createElement("div");
        div.className = "board glass" + (hoverExpand ? " collapsed" : "");
        div.setAttribute("ondragover", "allowDrop(event)");
        div.setAttribute("ondrop", `dropItem(event, ${i})`);

        const header = document.createElement("div");
        header.className = "board-header";

        const title = document.createElement("span");
        title.className = "board-title";
        title.contentEditable = true;
        title.innerText = board.name;
        title.onblur = () => renameBoard(i, title.innerText);

        const addBtn = document.createElement("button");
        addBtn.className = "add-inside";
        addBtn.innerText = "+";
        addBtn.onclick = () => openAddModal(i);

        const delBtn = document.createElement("button");
        delBtn.className = "delete-board";
        delBtn.innerText = "×";
        delBtn.onclick = () => {
            if (confirm("Delete this board?")) {
                data.splice(i, 1);
                save();
                render();
            }
        };

        header.appendChild(title);
        header.appendChild(addBtn);
        header.appendChild(delBtn);
        div.appendChild(header);

        const itemsDiv = document.createElement("div");
        itemsDiv.className = "items";

        board.items.forEach((item, j) => {
            const itemDiv = document.createElement("div");
            itemDiv.className = "item";
            itemDiv.draggable = true;
            itemDiv.dataset.board = i;
            itemDiv.dataset.index = j;
            itemDiv.ondragstart = dragStart;

            const img = document.createElement("img");
            img.src = item.icon || getFavicon(item.url);
            img.className = "icon";

            const link = document.createElement("a");
            link.href = item.url;
            link.target = "_blank";
            link.className = "link";
            link.innerText = item.title;

            const delItemBtn = document.createElement("button");
            delItemBtn.innerText = "×";
            delItemBtn.onclick = (e) => {
                e.stopPropagation();
                data[i].items.splice(j, 1);
                save();
                render();
            };

            itemDiv.appendChild(img);
            itemDiv.appendChild(link);
            itemDiv.appendChild(delItemBtn);
            itemsDiv.appendChild(itemDiv);
        });

        div.appendChild(itemsDiv);
        container.appendChild(div);
    });
}

function openAddModal(boardIdx) {
    currentBoardIdx = boardIdx;
    pendingIcon = "";
    pendingUrl = "";
    document.getElementById("modal").classList.remove("hidden");
    document.getElementById("urlInput").value = "";
    document.getElementById("titleInput").value = "";
    document.getElementById("iconPreview").src = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><rect fill='%23666' width='24' height='24'/></svg>";
    document.getElementById("urlInput").focus();
}

function closeModal() {
    document.getElementById("modal").classList.add("hidden");
    currentBoardIdx = null;
}

function updateIconPreview(url) {
    const preview = document.getElementById("iconPreview");
    if (url) {
        preview.src = getFavicon(url);
    } else {
        preview.src = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><rect fill='%23666' width='24' height='24'/></svg>";
    }
}

function saveBookmark() {
    let url = document.getElementById("urlInput").value.trim();
    const title = document.getElementById("titleInput").value.trim();
    
    if (!url) return;
    
    if (!url.startsWith("http://") && !url.startsWith("https://")) {
        url = "https://" + url;
    }
    
    let titleFinal = title;
    if (!titleFinal) {
        try {
            titleFinal = new URL(url).hostname;
        } catch {
            titleFinal = url;
        }
    }
    
    data[currentBoardIdx].items.push({ title: titleFinal, url, icon: pendingIcon });
    save();
    closeModal();
    render();
}

function uploadIcon(file) {
    const reader = new FileReader();
    reader.onload = e => {
        pendingIcon = e.target.result;
        document.getElementById("iconPreview").src = pendingIcon;
    };
    reader.readAsDataURL(file);
}

function clearIcon() {
    pendingIcon = "";
    updateIconPreview(pendingUrl);
}

document.getElementById("iconUpload").onchange = e => {
    if (e.target.files[0]) uploadIcon(e.target.files[0]);
};

document.getElementById("urlInput").oninput = e => {
    pendingUrl = e.target.value;
    if (!pendingIcon) updateIconPreview(pendingUrl);
};

document.getElementById("saveBtn").onclick = saveBookmark;
document.getElementById("cancelBtn").onclick = closeModal;

function renameBoard(i, newName) {
    if (!newName.trim()) return;
    data[i].name = newName;
    save();
}

function addBoard() {
    const name = prompt("Board name:");
    if (!name) return;
    data.push({ name, items: [] });
    save();
    render();
}

let draggedItem = null;

function dragStart(e) {
    draggedItem = {
        board: e.target.dataset.board,
        index: e.target.dataset.index
    };
}

function allowDrop(e) { e.preventDefault(); }

function dropItem(e, targetBoard) {
    e.preventDefault();
    if (!draggedItem) return;
    const item = data[draggedItem.board].items[draggedItem.index];
    data[draggedItem.board].items.splice(draggedItem.index, 1);
    data[targetBoard].items.push(item);
    save();
    render();
    draggedItem = null;
}

document.getElementById("addBoard").onclick = addBoard;

document.getElementById("settingsBtn").onclick = () => {
    document.getElementById("settingsMenu").classList.toggle("hidden");
};

document.getElementById("changeWallpaper").onclick = () => {
    document.getElementById("wallpaperInput").click();
};

document.getElementById("wallpaperInput").onchange = e => {
    const file = e.target.files[0];
    const reader = new FileReader();
    reader.onload = ev => {
        localStorage.setItem("wallpaper", ev.target.result);
        document.body.style.background = `url(${ev.target.result}) no-repeat center center fixed`;
        document.body.style.backgroundSize = "cover";
    };
    reader.readAsDataURL(file);
};

document.getElementById("toggleHoverExpand").onclick = () => {
    hoverExpand = !hoverExpand;
    localStorage.setItem("hoverExpand", hoverExpand);
    document.getElementById("toggleHoverExpand").innerText = hoverExpand ? "✓ Hover Expand" : "Hover Expand";
    render();
};

if (hoverExpand) {
    document.getElementById("toggleHoverExpand").innerText = "✓ Hover Expand";
}

const searchBar = document.getElementById("searchBar");
const resizeHandle = document.getElementById("resizeHandle");
let isResizing = false;
let startX, startY, startWidth, startHeight;

resizeHandle.addEventListener("mousedown", e => {
    isResizing = true;
    startX = e.clientX;
    startY = e.clientY;
    startWidth = searchBar.offsetWidth;
    startHeight = document.getElementById("searchInput").offsetHeight;
    document.body.style.cursor = "se-resize";
    e.preventDefault();
});

document.addEventListener("mousemove", e => {
    if (!isResizing) return;
    const newWidth = startWidth + (e.clientX - startX);
    const newHeight = 48 + (e.clientY - startY) * 0.3;
    searchBar.style.width = Math.max(200, Math.min(800, newWidth)) + "px";
    document.getElementById("searchInput").style.height = Math.max(40, Math.min(80, newHeight)) + "px";
});

document.addEventListener("mouseup", () => {
    if (isResizing) {
        isResizing = false;
        document.body.style.cursor = "";
    }
});

document.getElementById("settingsBtn").onclick = () => {
    document.getElementById("settingsMenu").classList.toggle("hidden");
};

document.getElementById("toggleSearch").onclick = () => {
    showSearch = !showSearch;
    localStorage.setItem("showSearch", showSearch);
    document.getElementById("toggleSearch").innerText = showSearch ? "✓ 🔍 Search Bar" : "🔍 Search Bar";
    render();
};

document.getElementById("toggleDragSearch").onclick = () => {
    dragSearch = !dragSearch;
    localStorage.setItem("dragSearch", dragSearch);
    document.getElementById("toggleDragSearch").innerText = dragSearch ? "✓ ⇄ Drag Search" : "⇄ Drag Search";
    render();
};

document.getElementById("toggleDragBoards").onclick = () => {
    dragBoards = !dragBoards;
    localStorage.setItem("dragBoards", dragBoards);
    document.getElementById("toggleDragBoards").innerText = dragBoards ? "✓ ⇄ Drag Boards" : "⇄ Drag Boards";
    render();
};

document.getElementById("searchInput").addEventListener("keydown", e => {
    if (e.key === "Enter") {
        let query = e.target.value.trim();
        if (query) {
            if (!query.startsWith("http://") && !query.startsWith("https://") && !query.includes(".")) {
                query = "https://www.google.com/search?q=" + encodeURIComponent(query);
            } else if (!query.startsWith("http://") && !query.startsWith("https://")) {
                query = "https://" + query;
            }
            window.open(query, "_blank");
            e.target.value = "";
        }
    }
});

function initMenuToggles() {
    document.getElementById("toggleSearch").innerText = showSearch ? "✓ 🔍 Search" : "🔍 Search";
    document.getElementById("toggleDragSearch").innerText = dragSearch ? "✓ ⇄ Drag Search" : "⇄ Drag Search";
    document.getElementById("toggleDragBoards").innerText = dragBoards ? "✓ ⇄ Drag Boards" : "⇄ Drag Boards";
    document.getElementById("toggleHoverExpand").innerText = hoverExpand ? "✓ ⤢ Hover Expand" : "⤢ Hover Expand";
}

let isDraggingEl = null;
let dragOffsetX, dragOffsetY;

function startDrag(e, el) {
    if (el.style.position === "absolute") {
        dragOffsetX = e.clientX - el.offsetLeft;
        dragOffsetY = e.clientY - el.offsetTop;
    } else {
        const rect = el.getBoundingClientRect();
        dragOffsetX = e.clientX - rect.left;
        dragOffsetY = e.clientY - rect.top;
        el.style.position = "absolute";
        el.style.left = rect.left + "px";
        el.style.top = rect.top + "px";
        el.style.zIndex = "10";
    }
    isDraggingEl = el;
    el.classList.add("dragging");
    e.preventDefault();
}

document.addEventListener("mousemove", e => {
    if (isDraggingEl) {
        isDraggingEl.style.position = "absolute";
        isDraggingEl.style.left = (e.clientX - dragOffsetX) + "px";
        isDraggingEl.style.top = (e.clientY - dragOffsetY) + "px";
    }
    if (isResizing) {
        const newWidth = startWidth + (e.clientX - startX);
        const newHeight = 48 + (e.clientY - startY) * 0.3;
        searchBar.style.width = Math.max(200, Math.min(800, newWidth)) + "px";
        document.getElementById("searchInput").style.height = Math.max(40, Math.min(80, newHeight)) + "px";
    }
});

document.addEventListener("mouseup", e => {
    if (isDraggingEl) {
        isDraggingEl.classList.remove("dragging");
        isDraggingEl = null;
    }
    if (isResizing) {
        isResizing = false;
        document.body.style.cursor = "";
    }
});

document.getElementById("searchBar").addEventListener("mousedown", e => {
    if (dragSearch && e.target.id !== "resizeHandle" && e.target.id !== "searchInput") {
        startDrag(e, document.getElementById("searchBar"));
    }
});

document.getElementById("boards").addEventListener("mousedown", e => {
    if (dragBoards) {
        startDrag(e, document.getElementById("boards"));
    }
});

chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs[0];
    if (!tab || !tab.url) return;
    if (data.length === 0) data.push({ name: "Quick Save", items: [] });
    if (!data[0].items.some(i => i.url === tab.url)) {
        data[0].items.unshift({ title: tab.title, url: tab.url, icon: "" });
        save();
    }
    render();
});

initMenuToggles();
render();