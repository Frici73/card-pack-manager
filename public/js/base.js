// consts
const input = document.querySelector("#filesParent input");
const add = document.querySelector("#addPack input");
const pilesContainer = document.getElementById("pileContainer");
const moveMode = document.querySelectorAll(
    'input[name="moveMode"]'
);

let photos = [];
let cardCount = {};
let pileCount = 0;
let piles = {}
let id = 0
const MAX_PILES = 7

// spans
document.getElementById("filesParent").addEventListener("click", () => input.click());
document.getElementById("addPack").addEventListener("click", () => add.click());

// Pile létrehozása

const imageUrls = new Map();

function getImageURL(file) {
    if (!imageUrls.has(file)) {
        imageUrls.set(file, URL.createObjectURL(file));
    }
    return imageUrls.get(file);
}

function getMoveMode() {
    return document.querySelector(
        'input[name="moveMode"]:checked'
    ).value;
}

// Character + rule képek összegyűjtése
function getGuideFiles() {
    const character = photos.find(
        file => file.name.toLowerCase() === "character.png"
    );

    const rules = photos.filter(
        file => /^rule\d*\.png$/i.test(file.name)
    );

    rules.sort((a, b) => {
        const getNumber = file => {
            const match = file.name.match(/^rule(\d*)\.png$/i);
            return match[1] === "" ? 0 : Number(match[1]);
        };

        return getNumber(a) - getNumber(b);
    });

    return [
        ...(character ? [character] : []),
        ...rules
    ];
}

// Normál kártyák
function getCardFiles() {
    return photos.filter(file => {
        const name = file.name.toLowerCase();

        return name !== "cover.png"
            && name !== "character.png"
            && !/^rule\d*\.png$/i.test(name);
    });
}

// Kép megjelenítése
function showImage(state) {
    if (state.hidden) return;

    const file = state.cards[state.index];

    state.image.src = file ? getImageURL(file) : "";
}

// Lapozás

function changeIMG(event, state) {
    if (state.hidden || state.cards.length === 0) return;

    const right = event.offsetX >= state.image.clientWidth / 2;

    if (state.isGuide) {
        // Guide pile: körbefordulás megmarad
        state.index += right ? 1 : -1;

        state.index = (
            (state.index % state.cards.length) + state.cards.length
        ) % state.cards.length;
    } else {
        // Normál pile: nincs körbefordulás
        if (right) {
            if (state.index < state.cards.length - 1) {
                state.index++;
            }
        } else {
            if (state.index > 0) {
                state.index--;
            }
        }
    }

    showImage(state);
}



function moveCard(sourceId, targetId) {
    if (sourceId === targetId) return;

    const source = piles[sourceId];
    const target = piles[targetId];

    if (!source || !target) return;

    // Guide pile nem lehet sem forrás, sem cél
    if (source.isGuide || target.isGuide) return;

    if (source.cards.length === 0) return;

    const card = source.cards[source.index];

    if (!card) return;

    // Kártya eltávolítása a forrásból
    source.cards.splice(source.index, 1);

    // Kártya elhelyezése a célpile-ban
    if (getMoveMode() === "top") {
        target.cards.unshift(card);
        target.index = 0;
    } else {
        target.cards.push(card);
        target.index = target.cards.length - 1;
    }

    // Forrás indexének korrigálása
    if (source.index >= source.cards.length) {
        source.index = Math.max(0, source.cards.length - 1);
    }

    // Képek frissítése
    showImage(source);
    showImage(target);
}


// Pile létrehozása
function createPile(normal = true) {
    if (pileCount >= MAX_PILES) return;

    const cid = id++;

    const pile = document.createElement("div");
    pile.className = "pile";
    pile.id = cid;

    const img = document.createElement("img");
    img.draggable =true

    // Minden pile saját állapota
    const state = {
        hidden: false,
        image: img,
        index: 0,
        cards: normal ? [] : getGuideFiles(),
        isGuide: !normal
    };

    img.addEventListener("dragstart", event => {
        if (state.isGuide || state.cards.length === 0) {
            event.preventDefault();
            return;
        }

        event.dataTransfer.setData("text/plain", String(cid));
        event.dataTransfer.effectAllowed = "move";
    });

    // Kártya megfogása
    pile.addEventListener("dragover", event => {
        if (state.isGuide) return;

        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        pile.classList.add("drag-over");
    });

    pile.addEventListener("dragleave", event => {
        if (!pile.contains(event.relatedTarget)) {
            pile.classList.remove("drag-over");
        }
    });

    pile.addEventListener("drop", event => {
        event.preventDefault();
        pile.classList.remove("drag-over");

        if (state.isGuide) return;

        const sourceId = Number(
            event.dataTransfer.getData("text/plain")
        );

        moveCard(sourceId, cid);
    });

    piles[cid] = state;

    img.addEventListener("click", event => {
        changeIMG(event, state);
    });

    if (normal) {
        // Delete
        const deleteBtn = document.createElement("input");
        deleteBtn.type = "button";
        deleteBtn.value = "Delete pile";

        deleteBtn.addEventListener("click", () => {
            delete piles[cid];
            pile.remove();
            pileCount--;
        });

        // Shuffle
        const shuffleBtn = document.createElement("input");
        shuffleBtn.type = "button";
        shuffleBtn.value = "Shuffle pile";

        shuffleBtn.addEventListener("click", () => {
            shufflePile(cid);
        });

        // Hide
        const hideCheckbox = document.createElement("input");
        hideCheckbox.type = "checkbox";

        hideCheckbox.addEventListener("change", () => {
            state.hidden = hideCheckbox.checked;

            if (state.hidden) {
                const cover = photos.find(
                    file => file.name.toLowerCase() === "cover.png"
                );

                if (!cover) {
                    hideCheckbox.checked = false;
                    state.hidden = false;
                    alert("Cover image not found!");
                    return;
                }

                img.src = getImageURL(cover);
            } else {
                showImage(state);
            }

            
        });

        // HTML összeállítása
        const deleteSpan = document.createElement("span");
        deleteSpan.append(deleteBtn, `${cid}: Delete pile`);
        deleteSpan.addEventListener("click", () => deleteBtn.click());

        const shuffleSpan = document.createElement("span");
        shuffleSpan.append(shuffleBtn, `${cid}: Shuffle pile`);
        shuffleSpan.addEventListener("click", () => shuffleBtn.click());

        const hideSpan = document.createElement("span");
        hideSpan.append(hideCheckbox, `${cid}: Hide cards`);

        hideSpan.addEventListener("click", event => {
            if (event.target !== hideCheckbox) {
                hideCheckbox.click();
                hideSpan.innerText = hideCheckbox.checked ? `${cid}: Show cards`: `${cid}: Hide cards`
                hideSpan.append(hideCheckbox)
            }
        });

        pile.append(img, deleteSpan, shuffleSpan, hideSpan);
    } else {
        pile.append(img);
    }

    pilesContainer.append(pile);

    pileCount++;
    showImage(state);
}

// A már létrehozott pile-ok frissítése fájlbetöltés után

function refreshPiles() {
    const states = Object.values(piles);

    // Az első normál pile megkeresése
    const cardPile = states.find(state => !state.isGuide);

    for (const state of states) {
        if (state.isGuide) {
            state.cards = getGuideFiles();
        } else if (state === cardPile) {
            state.cards = getCardFiles();
        } else {
            state.cards = [];
        }

        state.index = 0;
        showImage(state);
    }
}


// Shuffle funkció

function shufflePile(cid) {
    const state = piles[cid];

    // Érvényesség ellenőrzése
    if (!state || state.isGuide) return;

    // Üres vagy egyetlen kártyás pile-t nem kell keverni
    if (state.cards.length < 2) return;

    // Fisher-Yates shuffle
    for (let i = state.cards.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));

        [state.cards[i], state.cards[j]] =
            [state.cards[j], state.cards[i]];
    }

    // Visszaállás az első kártyára
    state.index = 0;

    // Kép frissítése (rejtett pile-nál nem változik a cover)
    showImage(state);
}


// Add pile
add.addEventListener("click", createPile);


const fileMode = document.querySelectorAll(
    'input[name="fileMode"]'
);

input.addEventListener("change", () => {
    const selectedFiles = Array.from(input.files);

    if (selectedFiles.length === 0) return;

    const newPhotos = selectedFiles.filter(
        file => file.type === "image/png"
    );

    const mode = document.querySelector(
        'input[name="fileMode"]:checked'
    ).value;

    if (mode === "add") {
        // Meglévő fájlok megtartása, azonos nevűek frissítése
        photos = [
            ...new Map(
                [...photos, ...newPhotos].map(file => [
                    file.name,
                    file
                ])
            ).values()
        ];
    } else {
        // Korábbi képek lecserélése
        for (const url of imageUrls.values()) {
            URL.revokeObjectURL(url);
        }

        imageUrls.clear();
        photos = newPhotos;
    }

    refreshPiles();

    input.value = "";
});


// Kezdő pile-ok
createPile(false)
for (let index = 0; index < 3; index++) {
    createPile();
}
