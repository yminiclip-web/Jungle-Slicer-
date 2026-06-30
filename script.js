/* ============================================
   JUNGLE SLICER - MAIN JAVASCRIPT LOGIC
   
   Struktur:
   1. DOM-Elemente selektieren
   2. Event-Listener für Upload & Drag-and-drop
   3. Image-Upload Handler
   4. Slicing-Algorithmus
   5. Reassembly-Funktion
   6. Download-Funktion
   7. Reset-Funktion
   ============================================ */

// ============================================
// 1. DOM-ELEMENTE SELEKTIEREN
// ============================================

// Output Size Controls
const outputWidthInput = document.getElementById('outputWidth');
const outputHeightInput = document.getElementById('outputHeight');
const unitSelect = document.getElementById('unitSelect');
const sizeInfoLabel = document.getElementById('sizeInfo');
const presetSimpleBtns = document.querySelectorAll('.preset-simple');

// Upload-Bereiche (Dropzones) - bis zu 3
const dropzones = [
    document.getElementById('dropzone_1'),
    document.getElementById('dropzone_2'),
    document.getElementById('dropzone_3')
];

const fileInputs = [
    document.getElementById('fileInput_1'),
    document.getElementById('fileInput_2'),
    document.getElementById('fileInput_3')
];

// Preview-Bereich
const previewSectionUpload = document.getElementById('previewSection_upload');
const canvasOriginals = [
    document.getElementById('canvasOriginal_1'),
    document.getElementById('canvasOriginal_2'),
    document.getElementById('canvasOriginal_3')
];

const previewItems = [
    document.getElementById('previewItem_1'),
    document.getElementById('previewItem_2'),
    document.getElementById('previewItem_3')
];

// Steuerungs-Buttons
const controlsSectionUpload = document.getElementById('controlsSection_upload');
const btnSliceUpload = document.getElementById('btnSlice_upload');
const btnResetUpload = document.getElementById('btnReset_upload');

// Result-Bereich
const resultSectionUpload = document.getElementById('resultSection_upload');
const canvasResultUpload = document.getElementById('canvasResult_upload');
const btnDownloadUpload = document.getElementById('btnDownload_upload');
const chkPreserveText = document.getElementById('chkPreserveText');
const chkUseCircles = document.getElementById('chkUseCircles');
const chkOverlapCircles = document.getElementById('chkOverlapCircles');
const circleOptions = document.getElementById('circleOptions');
const chkRandomBlendmodes = document.getElementById('chkRandomBlendmodes');
const chkColorizeOverlay = document.getElementById('chkColorizeOverlay');
const rngOverlayAlpha = document.getElementById('rngOverlayAlpha');
const lblOverlayAlpha = document.getElementById('lblOverlayAlpha');
const btnRandomizeColors = document.getElementById('btnRandomizeColors');
const chkGlobalDuotone = document.getElementById('chkGlobalDuotone');
const topAudioPlay = document.getElementById('topAudioPlay');
const audioPlayer = document.getElementById('audioPlayer');
const themeSwipeHandle = document.getElementById('themeSwipeHandle');
const themeCurtain = document.getElementById('themeCurtain');
const themeStateLabel = document.getElementById('themeStateLabel');
let currentTheme = document.body.classList.contains('theme-new') ? 'new' : 'old';
let swipeStartX = null;
let swipeStartY = null;
let dragActive = false;
const SWIPE_THRESHOLD = 0.35;
const MAX_DOWN_LIGHTEN = 20;
let lastGlobalDuotone = null; // {a:[r,g,b], b:[r,g,b]}
if (btnRandomizeColors) btnRandomizeColors.disabled = true;

function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
}

function updateThemeState() {
    const isNew = currentTheme === 'new';
    document.body.classList.toggle('theme-new', isNew);
    document.body.classList.toggle('theme-old', !isNew);
    if (themeStateLabel) {
        themeStateLabel.textContent = isNew ? 'New Look' : 'Old Look';
    }
    if (themeCurtain) {
        themeCurtain.style.width = '0';
    }
    const arrowEl = themeSwipeHandle && themeSwipeHandle.querySelector('.theme-swipe-arrow');
    if (arrowEl) {
        arrowEl.textContent = isNew ? '→' : '←';
    }
    resetBgLightAdjust();
}

function updatePageBackgroundAdjust(value) {
    document.documentElement.style.setProperty('--page-bg-light-adjust', `${value}%`);
}

function resetBgLightAdjust() {
    updatePageBackgroundAdjust(0);
}

function setCurtainWidth(percent) {
    if (!themeCurtain) return;
    themeCurtain.style.width = `${Math.min(100, Math.max(0, percent))}%`;
}

function handleThemeSwipeStart(event) {
    swipeStartX = event.clientX;
    swipeStartY = event.clientY;
    dragActive = true;
    if (themeSwipeHandle) {
        themeSwipeHandle.classList.add('dragging');
        themeSwipeHandle.style.transition = 'none';
    }
    if (themeCurtain) {
        themeCurtain.style.transition = 'none';
    }
    if (event.preventDefault) {
        event.preventDefault();
    }
}

function handleThemeSwipeMove(event) {
    if (!dragActive || swipeStartX === null || swipeStartY === null) return;
    const deltaX = Math.max(0, swipeStartX - event.clientX);
    const progress = clamp(deltaX / Math.max(1, window.innerWidth * 0.7), 0, 1);
    setCurtainWidth(progress * 100);
    if (themeSwipeHandle) {
        // Handle travels with the left edge of the curtain
        themeSwipeHandle.style.right = `${progress * 100}%`;
    }
}

function completeThemeSwipe(event) {
    if (!dragActive) return;
    dragActive = false;
    const endX = event && event.clientX != null ? event.clientX : swipeStartX;
    const deltaX = Math.max(0, swipeStartX - endX);
    const progress = clamp(deltaX / Math.max(1, window.innerWidth * 0.7), 0, 1);
    if (progress >= SWIPE_THRESHOLD) {
        currentTheme = currentTheme === 'new' ? 'old' : 'new';
    }
    if (themeCurtain) {
        themeCurtain.style.transition = 'width 0.45s cubic-bezier(0.4, 0, 0.2, 1)';
        setCurtainWidth(0);
    }
    if (themeSwipeHandle) {
        themeSwipeHandle.style.transition = 'right 0.45s cubic-bezier(0.4, 0, 0.2, 1)';
        themeSwipeHandle.style.right = '0px';
    }
    swipeStartX = null;
    swipeStartY = null;
    if (themeSwipeHandle) {
        themeSwipeHandle.classList.remove('dragging');
    }
    updateThemeState();
}

if (themeSwipeHandle) {
    themeSwipeHandle.addEventListener('pointerdown', handleThemeSwipeStart);
    window.addEventListener('pointermove', handleThemeSwipeMove);
    window.addEventListener('pointerup', completeThemeSwipe);
    window.addEventListener('pointercancel', completeThemeSwipe);
    themeSwipeHandle.addEventListener('click', () => {
        if (!dragActive) {
            currentTheme = currentTheme === 'new' ? 'old' : 'new';
            updateThemeState();
        }
    });
}

updateThemeState();

// ============================================
// 2. GLOBALE VARIABLEN
// ============================================

let loadedImages = [null, null, null];  // Array mit bis zu 3 Bildern
let imagePieces = [];      // Array mit den zerschnittenen Bilteilen
let allImagePieces = [];   // Array mit Teilen von ALLEN Bildern
let textRegionsByImage = [null, null, null];
let lastShuffledPieces = null;
let lastDrawConfig = null;
let downloadCounter = 1;

// Output Size Variables
let outputWidth = 210; // default value shown in inputs
let outputHeight = 297;
const DPI = 300; // mm to px conversion (dpi)
let unit = 'mm';

// ============================================
// 3. KONSTANTEN
// ============================================

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
const MIN_SLICES = 8;                   // Minimum Anzahl Schnitte
const MAX_SLICES = 20;                  // Maximum Anzahl Schnitte

// ============================================
// 4. EVENT-LISTENER: UPLOAD (für alle 3 Dropzones)
// ============================================

// Loop durch alle 3 Upload-Bereiche
dropzones.forEach((dropzone, index) => {
    const fileInput = fileInputs[index];
    
    // Klick auf Dropzone → File-Input öffnen
    dropzone.addEventListener('click', () => {
        fileInput.click();
    });

    // File Input Change → Datei verarbeiten
    fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            handleFileUpload(file, index);
        }
    });

    // ============================================
    // 5. EVENT-LISTENER: DRAG & DROP (für alle 3 Dropzones)
    // ============================================

    // Drag Over: Styling anzeigen
    dropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropzone.classList.add('drag-over');
        if (document.body.classList.contains('theme-new') && Math.random() < 0.3) {
            spawnDragParticle(dropzone);
        }
    });

    // Drag Leave: Styling entfernen
    dropzone.addEventListener('dragleave', () => {
        dropzone.classList.remove('drag-over');
    });

    // Drop: Datei verarbeiten
    dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.classList.remove('drag-over');
        
        const file = e.dataTransfer.files[0];
        if (file) {
            handleFileUpload(file, index);
        }
    });
});

// ============================================
// 6. BUTTON-EVENTS
// ============================================

btnSliceUpload.addEventListener('click', async () => {
    await sliceAndReassemble();
});

btnResetUpload.addEventListener('click', () => {
    resetApp();
});

btnDownloadUpload.addEventListener('click', () => {
    downloadResultImage();
});

if (topAudioPlay && audioPlayer) {
    topAudioPlay.addEventListener('click', () => {
        window.open('https://soundcloud.com/jaan-borbo/ltj-bukem-twilight-voyage-original-12-mix', '_blank');
    });
}

// ============================================
// 6b. EVENT-LISTENER: OUTPUT SIZE CONTROLS
// ============================================

// Preset Buttons (minimal DIN presets)
presetSimpleBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        const mmW = parseFloat(btn.dataset.mmWidth);
        const mmH = parseFloat(btn.dataset.mmHeight);
        unitSelect.value = 'mm';
        outputWidthInput.value = mmW;
        outputHeightInput.value = mmH;
        updateSizeInfo();
    });
});

// Input listeners simply update the info label
outputWidthInput.addEventListener('input', () => updateSizeInfo());
outputHeightInput.addEventListener('input', () => updateSizeInfo());

// Unit selector: convert values when switching units
unitSelect.addEventListener('change', (e) => {
    const newUnit = e.target.value;
    const curW = parseFloat(outputWidthInput.value) || 0;
    const curH = parseFloat(outputHeightInput.value) || 0;
    if (newUnit === 'px') {
        // mm -> px
        outputWidthInput.value = Math.round(mmToPx(curW));
        outputHeightInput.value = Math.round(mmToPx(curH));
    } else {
        // px -> mm
        outputWidthInput.value = Math.round(pxToMm(curW));
        outputHeightInput.value = Math.round(pxToMm(curH));
    }
    updateSizeInfo();
});

if (chkRandomBlendmodes) {
    chkRandomBlendmodes.addEventListener('change', () => {
        if (!lastShuffledPieces || !lastDrawConfig) return;
        if (chkRandomBlendmodes.checked) {
            lastShuffledPieces.forEach(piece => {
                piece.blendMode = getRandomBlendMode();
            });
        } else {
            lastShuffledPieces.forEach(piece => {
                piece.blendMode = 'source-over';
            });
        }
        drawReassembledImage(lastShuffledPieces, lastDrawConfig.rows, lastDrawConfig.cols, lastDrawConfig.baseWidth, lastDrawConfig.baseHeight);
    });
}

if (chkUseCircles && chkOverlapCircles && circleOptions) {
    const updateCircleOptionsVisibility = () => {
        const show = chkUseCircles.checked;
        circleOptions.style.display = show ? 'block' : 'none';
        chkOverlapCircles.disabled = !show;
        if (!show) {
            chkOverlapCircles.checked = false;
        }
    };

    chkUseCircles.addEventListener('change', updateCircleOptionsVisibility);
    updateCircleOptionsVisibility();
}

if (chkColorizeOverlay) {
    chkColorizeOverlay.addEventListener('change', () => {
        if (!lastShuffledPieces || !lastDrawConfig) return;
        // If global duotone is active, toggling per-piece colorize should do nothing
        if (chkGlobalDuotone && chkGlobalDuotone.checked) {
            // apply global duotone
            if (lastGlobalDuotone) applyGlobalDuotone(lastGlobalDuotone.a, lastGlobalDuotone.b);
            return;
        }

        if (chkColorizeOverlay.checked) {
            const pair = generateRandomColorPair();
            const alpha = getOverlayAlpha();
            lastShuffledPieces.forEach(piece => {
                piece.colorOverlay = Math.random() < 0.5 ? pair[0] : pair[1];
                piece.overlayAlpha = alpha;
            });
        } else {
            lastShuffledPieces.forEach(piece => {
                piece.colorOverlay = null;
                piece.overlayAlpha = 0;
            });
        }
        drawReassembledImage(lastShuffledPieces, lastDrawConfig.rows, lastDrawConfig.cols, lastDrawConfig.baseWidth, lastDrawConfig.baseHeight);
    });
}

// Initialize overlay alpha label and add listener
if (rngOverlayAlpha && lblOverlayAlpha) {
    lblOverlayAlpha.textContent = `${rngOverlayAlpha.value}%`;
    rngOverlayAlpha.addEventListener('input', (e) => {
        const pct = e.target.value;
        lblOverlayAlpha.textContent = `${pct}%`;
        // If colorize active and we have a last result, update alpha and redraw
        if (chkColorizeOverlay && chkColorizeOverlay.checked && lastShuffledPieces && lastDrawConfig) {
            const alpha = getOverlayAlpha();
            lastShuffledPieces.forEach(p => p.overlayAlpha = alpha);
            drawReassembledImage(lastShuffledPieces, lastDrawConfig.rows, lastDrawConfig.cols, lastDrawConfig.baseWidth, lastDrawConfig.baseHeight);
        }
    });
}

function getOverlayAlpha() {
    if (rngOverlayAlpha && rngOverlayAlpha.value != null) {
        return Number(rngOverlayAlpha.value) / 100;
    }
    return 0.6;
}

// Button: Neue Farben (nur Farben neu würfeln, kein Reshuffle)
if (btnRandomizeColors) {
    btnRandomizeColors.addEventListener('click', () => {
        if (!lastShuffledPieces || !lastDrawConfig) {
            showError('Kein Ergebnis verfügbar — zuerst Bild erzeugen.');
            return;
        }

        if (chkGlobalDuotone && chkGlobalDuotone.checked) {
            const a = randomRgb();
            const b = randomRgb();
            lastGlobalDuotone = { a, b };
            drawReassembledImage(lastShuffledPieces, lastDrawConfig.rows, lastDrawConfig.cols, lastDrawConfig.baseWidth, lastDrawConfig.baseHeight);
            applyGlobalDuotone(a, b);
            return;
        }

        if (!chkColorizeOverlay.checked) {
            chkColorizeOverlay.checked = true;
        }

        randomizePieceColorOverlay();
        drawReassembledImage(lastShuffledPieces, lastDrawConfig.rows, lastDrawConfig.cols, lastDrawConfig.baseWidth, lastDrawConfig.baseHeight);
    });
}

function randomizePieceColorOverlay() {
    const pair = generateRandomColorPair();
    const alpha = getOverlayAlpha();
    lastShuffledPieces.forEach(piece => {
        piece.colorOverlay = Math.random() < 0.5 ? pair[0] : pair[1];
        piece.overlayAlpha = alpha;
    });
}

// Wenn der Global-Duotone-Checkbox-Status sich ändert, Button-Availability anpassen
if (chkGlobalDuotone) {
    chkGlobalDuotone.addEventListener('change', () => {
        if (!lastShuffledPieces || !lastDrawConfig) return;
        if (chkGlobalDuotone.checked) {
            btnRandomizeColors.disabled = false;
            if (!lastGlobalDuotone) {
                lastGlobalDuotone = { a: randomRgb(), b: randomRgb() };
            }
            drawReassembledImage(lastShuffledPieces, lastDrawConfig.rows, lastDrawConfig.cols, lastDrawConfig.baseWidth, lastDrawConfig.baseHeight);
            applyGlobalDuotone(lastGlobalDuotone.a, lastGlobalDuotone.b);
        } else {
            if (!(chkColorizeOverlay && chkColorizeOverlay.checked)) {
                btnRandomizeColors.disabled = !lastShuffledPieces;
            }
            drawReassembledImage(lastShuffledPieces, lastDrawConfig.rows, lastDrawConfig.cols, lastDrawConfig.baseWidth, lastDrawConfig.baseHeight);
        }
    });
}

// ============================================
// 7. FUNKTIONEN: FILE HANDLING
// ============================================

/**
 * handleFileUpload(file, imageIndex)
 * Validiert die hochgeladene Datei (Format, Größe)
 * und lädt das Bild an der angegebenen Index-Position
 * imageIndex: 0, 1, oder 2
 */
function handleFileUpload(file, imageIndex) {
    // Validiere Dateityp (JPG oder PNG)
    if (!file.type.match('image/(jpeg|png)')) {
        showError('❌ Fehler: Nur JPG und PNG-Dateien erlaubt!');
        return;
    }

    // Validiere Dateigröße (max. 10 MB)
    if (file.size > MAX_FILE_SIZE) {
        showError(`❌ Fehler: Datei zu groß! Max. 10 MB, deine Datei ist ${(file.size / (1024 * 1024)).toFixed(2)} MB.`);
        return;
    }

    // Lese die Datei als Data URL
    const reader = new FileReader();
    reader.onload = (e) => {
        displayLoadedImage(e.target.result, imageIndex);
    };
    reader.readAsDataURL(file);
}

/**
 * displayLoadedImage(imageSrc, imageIndex)
 * Zeigt das Bild im Canvas an (für Bild 1, 2 oder 3)
 * und aktiviert die Steuerungs-Buttons, wenn mindestens 1 Bild geladen
 */
function displayLoadedImage(imageSrc, imageIndex) {
    const img = new Image();
    
    img.onload = () => {
        // Speichere das Bild global
        loadedImages[imageIndex] = img;
        textRegionsByImage[imageIndex] = [];
        
        // Zeichne das Bild auf den entsprechenden Canvas
        const canvas = canvasOriginals[imageIndex];
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        
        // Zeige Preview-Item
        previewItems[imageIndex].style.display = 'block';
        
        // Zeige Preview-Section (falls nicht schon sichtbar)
        if (previewSectionUpload.style.display === 'none') {
            previewSectionUpload.style.display = 'block';
        }
        
        // Zeige Steuerungs-Section, wenn mindestens 1 Bild geladen
        const hasAtLeastOneImage = loadedImages.some(img => img !== null);
        if (hasAtLeastOneImage && controlsSectionUpload.style.display === 'none') {
            controlsSectionUpload.style.display = 'flex';
        }
    };
    
    img.src = imageSrc;
}

/**
 * showError(message)
 * Zeigt eine Fehlermeldung an
 */
function showError(message) {
    alert(message);
}

// ============================================
// 8. FUNKTIONEN: SLICING-ALGORITHMUS
// ============================================

/**
 * sliceAndReassemble()
 * Hauptfunktion: Zerschneidet die hochgeladenen Bilder in ein zufälliges Grid
 * und setzt sie dann durcheinander wieder zusammen
 */
async function sliceAndReassemble() {
    // Prüfe ob mindestens 1 Bild geladen ist
    const loadedImagesList = loadedImages.filter(img => img !== null);
    if (loadedImagesList.length === 0) {
        showError('❌ Kein Bild geladen!');
        return;
    }

    const originalButtonText = btnSliceUpload.textContent;
    btnSliceUpload.disabled = true;
    btnSliceUpload.textContent = '⏳ Bitte warten...';

    try {
        // Verwende die eingestellte Output-Größe (konvertiert in px) statt der Bildgröße
        const { width: baseWidth, height: baseHeight } = getOutputPx();

        // Wähle zufällige Grid-Größe (Rows x Cols) zwischen 6-20 Teilen
        const gridLayout = generateRandomGridLayout();
        const rows = gridLayout.rows;
        const cols = gridLayout.cols;

        const useCircles = chkUseCircles && chkUseCircles.checked;
        const overlapCircles = useCircles && chkOverlapCircles && chkOverlapCircles.checked;
        const preserveText = chkPreserveText && chkPreserveText.checked && !useCircles;

        // Zerschneide ALLE hochgeladenen Bilder in Teile, mit optionaler Text-Erhaltung
        allImagePieces = [];
        for (let index = 0; index < loadedImages.length; index++) {
            const img = loadedImages[index];
            if (img !== null) {
                const scaledImg = scaleImage(img, baseWidth, baseHeight);
                if (preserveText) {
                    await detectTextRegionsForImage(scaledImg, index);
                }
                const pieces = useCircles
                    ? sliceImageIntoCircles(scaledImg, rows, cols)
                    : sliceImageIntoGrid(scaledImg, rows, cols, preserveText ? textRegionsByImage[index] : []);
                allImagePieces = allImagePieces.concat(pieces);
            }
        }

        // Mische die Teile zufällig
        const shuffledPieces = shuffleArray([...allImagePieces]);

        // Weisen Sie jedem Teil optional einen zufälligen Blendmode zu
        if (chkRandomBlendmodes && chkRandomBlendmodes.checked) {
            shuffledPieces.forEach(piece => {
                piece.blendMode = getRandomBlendMode();
            });
        } else {
            shuffledPieces.forEach(piece => {
                piece.blendMode = 'source-over';
            });
        }

        // Wenn Global Duotone aktiv: ignorieren wir per-piece Blend/Overlay und speichern Farben
        if (chkGlobalDuotone && chkGlobalDuotone.checked) {
            // clear per-piece styles
            shuffledPieces.forEach(piece => {
                piece.blendMode = 'source-over';
                piece.colorOverlay = null;
                piece.overlayAlpha = 0;
            });
            // Erzeuge ein globales Farbpaar
            const a = randomRgb();
            const b = randomRgb();
            lastGlobalDuotone = { a, b };
        } else {
            // Wenn Colorize Overlay aktiviert: erzeuge ein zufälliges Farben-Paar und weise pro Stück eine der beiden Farben zu
            if (chkColorizeOverlay && chkColorizeOverlay.checked) {
                const pair = generateRandomColorPair();
                const alpha = getOverlayAlpha();
                shuffledPieces.forEach(piece => {
                    piece.colorOverlay = Math.random() < 0.5 ? pair[0] : pair[1];
                    piece.overlayAlpha = alpha;
                });
            } else {
                shuffledPieces.forEach(piece => {
                    piece.colorOverlay = null;
                    piece.overlayAlpha = 0;
                });
            }
            lastGlobalDuotone = null;
        }

        lastShuffledPieces = shuffledPieces;
        if (btnRandomizeColors) btnRandomizeColors.disabled = false;
        lastDrawConfig = { rows, cols, baseWidth, baseHeight };

        drawReassembledImage(shuffledPieces, rows, cols, baseWidth, baseHeight);
        // Falls Global Duotone aktiv, wende Post-Process an
        if (chkGlobalDuotone && chkGlobalDuotone.checked && lastGlobalDuotone) {
            applyGlobalDuotone(lastGlobalDuotone.a, lastGlobalDuotone.b);
        }
        resultSectionUpload.style.display = 'block';
        // #8 Curtain wipe reveal
        if (document.body.classList.contains('theme-new')) {
            const resContainer = document.querySelector('#resultSection_upload .result-container');
            if (resContainer) {
                resContainer.classList.remove('theme-reveal');
                void resContainer.offsetWidth;
                resContainer.classList.add('theme-reveal');
            }
        }
    } catch (error) {
        console.error(error);
        showError('❌ Fehler beim Erstellen des Ergebnisses. Bitte versuche es erneut.');
    } finally {
        btnSliceUpload.disabled = false;
        btnSliceUpload.textContent = originalButtonText;
    }
}

/**
 * scaleImage(image, targetWidth, targetHeight)
 * Synchrone Skalierung: gibt ein Canvas zurück
 */
function scaleImage(image, targetWidth, targetHeight) {
    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0, targetWidth, targetHeight);
    return canvas;
}

/**
 * generateRandomGridLayout()
 * Wählt eine zufällige Grid-Größe
 * dass die Gesamtanzahl Teile zwischen 6 und 20 liegt
 */
function generateRandomGridLayout() {
    // Mögliche Grid-Layouts (rows x cols)
    const possibleLayouts = [
        { rows: 2, cols: 3 },   // 6 Teile
        { rows: 3, cols: 2 },   // 6 Teile
        { rows: 3, cols: 3 },   // 9 Teile
        { rows: 2, cols: 4 },   // 8 Teile
        { rows: 4, cols: 2 },   // 8 Teile
        { rows: 4, cols: 3 },   // 12 Teile
        { rows: 3, cols: 4 },   // 12 Teile
        { rows: 4, cols: 4 },   // 16 Teile
        { rows: 4, cols: 5 },   // 20 Teile
        { rows: 5, cols: 4 }    // 20 Teile
    ];
    
    // Wähle zufällig ein Layout
    const randomIndex = Math.floor(Math.random() * possibleLayouts.length);
    return possibleLayouts[randomIndex];
}

/**
 * sliceImageIntoGrid(image, rows, cols)
 * Zerschneidet das Bild in ein regelmäßiges Grid
 * Alle Teile haben die gleiche Größe
 */
function sliceImageIntoGrid(image, rows, cols, textRegions = []) {
    const pieces = [];
    const xCuts = computeTextAwareCuts(image.width, cols, textRegions, 'x');
    const yCuts = computeTextAwareCuts(image.height, rows, textRegions, 'y');
    const xPositions = [0, ...xCuts, image.width];
    const yPositions = [0, ...yCuts, image.height];

    for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
            const x = xPositions[col];
            const y = yPositions[row];
            const tileWidth = xPositions[col + 1] - x;
            const tileHeight = yPositions[row + 1] - y;

            const tileCanvas = document.createElement('canvas');
            tileCanvas.width = tileWidth;
            tileCanvas.height = tileHeight;
            const tileCtx = tileCanvas.getContext('2d');
            tileCtx.drawImage(
                image,
                x, y, tileWidth, tileHeight,
                0, 0, tileWidth, tileHeight
            );

            pieces.push({
                canvas: tileCanvas,
                originalRow: row,
                originalCol: col,
                width: tileWidth,
                height: tileHeight,
                shape: 'rect'
            });
        }
    }

    return pieces;
}

function sliceImageIntoCircles(image, rows, cols) {
    const pieces = [];
    const cellWidth = image.width / cols;
    const cellHeight = image.height / rows;

    for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
            const minCell = Math.min(cellWidth, cellHeight);
            const baseSize = Math.max(28, Math.round(minCell * (0.6 + Math.random() * 0.7)));
            const aspectRatio = 0.5 + Math.random() * 1.5; // makes ovals or round shapes
            const width = Math.max(24, Math.round(baseSize * aspectRatio));
            const height = Math.max(24, Math.round(baseSize / aspectRatio));
            const baseX = col * cellWidth;
            const baseY = row * cellHeight;
            const maxOffsetX = Math.max(0, cellWidth - width);
            const maxOffsetY = Math.max(0, cellHeight - height);
            const offsetX = Math.round(Math.random() * maxOffsetX);
            const offsetY = Math.round(Math.random() * maxOffsetY);
            const srcX = Math.min(Math.max(0, Math.round(baseX + offsetX)), image.width - width);
            const srcY = Math.min(Math.max(0, Math.round(baseY + offsetY)), image.height - height);

            const tileCanvas = document.createElement('canvas');
            tileCanvas.width = width;
            tileCanvas.height = height;
            const tileCtx = tileCanvas.getContext('2d');

            tileCtx.save();
            tileCtx.beginPath();
            tileCtx.ellipse(width / 2, height / 2, width / 2, height / 2, 0, 0, Math.PI * 2);
            tileCtx.closePath();
            tileCtx.clip();
            tileCtx.drawImage(image, srcX, srcY, width, height, 0, 0, width, height);
            tileCtx.restore();

            pieces.push({
                canvas: tileCanvas,
                originalRow: row,
                originalCol: col,
                width: width,
                height: height,
                shape: 'ellipse'
            });
        }
    }

    return pieces;
}

/**
 * drawReassembledImage(shuffledPieces, rows, cols, baseWidth, baseHeight)
 * Zeichnet die gemischten Teile auf den Result-Canvas
 * Die Teile werden in einem Grid angeordnet (verschiedene Reihenfolge)
 * und jedes Teil wird passend skaliert
 */
function drawReassembledImage(shuffledPieces, rows, cols, baseWidth, baseHeight) {
    canvasResultUpload.width = baseWidth;
    canvasResultUpload.height = baseHeight;

    const ctx = canvasResultUpload.getContext('2d');
    ctx.clearRect(0, 0, baseWidth, baseHeight);

    const useEllipsePieces = shuffledPieces.some(piece => piece.shape === 'ellipse');
    if (useEllipsePieces) {
        ctx.fillStyle = '#111';
        ctx.fillRect(0, 0, baseWidth, baseHeight);
    }

    const targetTileWidth = baseWidth / cols;
    const targetTileHeight = baseHeight / rows;
    const overlapCircles = chkOverlapCircles && chkOverlapCircles.checked;

    shuffledPieces.forEach((piece, index) => {
        // Use cached draw parameters if available so redraws (colors only) don't move pieces
        if (!piece.drawParams) {
            const newRow = Math.floor(index / cols);
            const newCol = index % cols;
            const cellCenterX = newCol * targetTileWidth + targetTileWidth / 2;
            const cellCenterY = newRow * targetTileHeight + targetTileHeight / 2;
            const isEllipse = piece.shape === 'ellipse';

            let drawX;
            let drawY;
            let drawWidth;
            let drawHeight;
            let rotation = 0;

            if (isEllipse) {
                const scaleFactor = Math.min(targetTileWidth / piece.width, targetTileHeight / piece.height);
                const extraScale = overlapCircles ? 1.0 + Math.random() * 0.75 : 0.66 + Math.random() * 0.5;
                const scale = scaleFactor * extraScale;
                drawWidth = Math.max(24, piece.width * scale);
                drawHeight = Math.max(24, piece.height * scale);
                rotation = (Math.random() - 0.5) * (overlapCircles ? Math.PI * 0.8 : Math.PI * 0.25);

                if (overlapCircles) {
                    const maxX = Math.max(0, baseWidth - drawWidth);
                    const maxY = Math.max(0, baseHeight - drawHeight);
                    drawX = Math.random() * maxX;
                    drawY = Math.random() * maxY;
                } else {
                    const shiftRangeX = targetTileWidth * 0.4;
                    const shiftRangeY = targetTileHeight * 0.4;
                    const randomShiftX = (Math.random() - 0.5) * shiftRangeX;
                    const randomShiftY = (Math.random() - 0.5) * shiftRangeY;
                    drawX = cellCenterX - drawWidth / 2 + randomShiftX;
                    drawY = cellCenterY - drawHeight / 2 + randomShiftY;
                }
            } else {
                drawX = newCol * targetTileWidth;
                drawY = newRow * targetTileHeight;
                drawWidth = targetTileWidth;
                drawHeight = targetTileHeight;
            }

            piece.drawParams = {
                drawX,
                drawY,
                drawWidth,
                drawHeight,
                rotation: rotation || 0
            };
        }

        const { drawX, drawY, drawWidth, drawHeight, rotation } = piece.drawParams;
        const isEllipseNow = piece.shape === 'ellipse';

        const prevOperation = ctx.globalCompositeOperation;
        ctx.globalCompositeOperation = piece.blendMode || 'source-over';

        if (isEllipseNow) {
            ctx.save();
            ctx.translate(drawX + drawWidth / 2, drawY + drawHeight / 2);
            ctx.rotate(rotation);
            ctx.drawImage(piece.canvas, -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight);

            if (piece.colorOverlay) {
                ctx.beginPath();
                ctx.ellipse(0, 0, drawWidth / 2, drawHeight / 2, 0, 0, Math.PI * 2);
                ctx.closePath();
                ctx.clip();
                ctx.globalCompositeOperation = 'overlay';
                ctx.globalAlpha = piece.overlayAlpha != null ? piece.overlayAlpha : 0.6;
                ctx.fillStyle = piece.colorOverlay;
                ctx.fillRect(-drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight);
            }
            ctx.restore();
        } else {
            ctx.drawImage(piece.canvas, drawX, drawY, drawWidth, drawHeight);
            if (piece.colorOverlay) {
                const prevAlpha = ctx.globalAlpha;
                ctx.globalCompositeOperation = 'overlay';
                ctx.globalAlpha = piece.overlayAlpha != null ? piece.overlayAlpha : 0.6;
                ctx.fillStyle = piece.colorOverlay;
                ctx.fillRect(drawX, drawY, drawWidth, drawHeight);
                ctx.globalAlpha = prevAlpha;
                ctx.globalCompositeOperation = prevOperation;
            }
        }

        ctx.globalCompositeOperation = prevOperation;
    });
    // Adjust displayed size so result appears larger and centered
    adjustResultCanvasDisplay();
}

/**
 * adjustResultCanvasDisplay()
 * Scales the displayed size of the result canvas so it is larger than previews
 * while preserving the chosen output aspect ratio and remaining centered.
 */
function adjustResultCanvasDisplay() {
    if (!canvasResultUpload) return;
    const container = document.querySelector('#resultSection_upload .result-container') || document.body;
    const containerWidth = Math.max(320, Math.min(container.clientWidth || window.innerWidth, window.innerWidth));
    const intrinsicW = canvasResultUpload.width || canvasResultUpload.naturalWidth || 1;
    const intrinsicH = canvasResultUpload.height || canvasResultUpload.naturalHeight || 1;

    // Desired maximum display width/height (prefer large visual result)
    const desiredMaxWidth = Math.min(containerWidth * 0.95, 1400);
    const desiredMaxHeight = Math.min(window.innerHeight * 0.8, 1400);

    let scale = Math.min(desiredMaxWidth / intrinsicW, desiredMaxHeight / intrinsicH);
    // allow upscaling so result can be larger than previews (max 2x)
    const maxScale = 2;
    scale = Math.min(Math.max(scale, 0.1), maxScale);

    let displayW = Math.round(intrinsicW * scale);
    let displayH = Math.round(intrinsicH * scale);

    // Ensure result is noticeably larger than previews (preview min-height ~180px)
    const minDesiredDisplayH = 220;
    if (displayH < minDesiredDisplayH) {
        displayH = minDesiredDisplayH;
        displayW = Math.round(displayH * (intrinsicW / intrinsicH));
    }

    canvasResultUpload.style.width = displayW + 'px';
    canvasResultUpload.style.height = displayH + 'px';
}

// Adjust when window resizes
window.addEventListener('resize', () => {
    // only adjust if result is visible
    if (resultSectionUpload && resultSectionUpload.style.display !== 'none') {
        adjustResultCanvasDisplay();
    }
});

function generateRandomColorPair() {
    return [getRandomColor(), getRandomColor()];
}

function getRandomColor() {
    const h = Math.floor(Math.random() * 360);
    const s = 60 + Math.floor(Math.random() * 40); // 60-100%
    const l = 40 + Math.floor(Math.random() * 20); // 40-60%
    return `hsl(${h} ${s}% ${l}%)`;
}

function randomRgb() {
    const r = Math.floor(Math.random() * 256);
    const g = Math.floor(Math.random() * 256);
    const b = Math.floor(Math.random() * 256);
    return [r, g, b];
}

function rgbToCss(rgb) {
    return `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
}

function applyGlobalDuotone(aRgb, bRgb) {
    try {
        const ctx = canvasResultUpload.getContext('2d');
        const w = canvasResultUpload.width;
        const h = canvasResultUpload.height;
        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;
        for (let i = 0; i < data.length; i += 4) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            // luminance 0..1
            const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
            // linear interpolate between aRgb and bRgb
            data[i] = Math.round(aRgb[0] * (1 - lum) + bRgb[0] * lum);
            data[i + 1] = Math.round(aRgb[1] * (1 - lum) + bRgb[1] * lum);
            data[i + 2] = Math.round(aRgb[2] * (1 - lum) + bRgb[2] * lum);
            // alpha stays the same
        }
        ctx.putImageData(imageData, 0, 0);
    } catch (err) {
        console.error('Duotone failed', err);
    }
}

function computeTextAwareCuts(length, count, textRegions, axis) {
    const cuts = [];
    const tileSize = length / count;

    for (let i = 1; i < count; i++) {
        cuts.push(i * tileSize);
    }

    if (!textRegions || textRegions.length === 0) {
        return cuts;
    }

    for (let i = 0; i < cuts.length; i++) {
        let cut = cuts[i];
        for (const region of textRegions) {
            const start = axis === 'x' ? region.x : region.y;
            const end = axis === 'x' ? region.x + region.width : region.y + region.height;
            if (start < cut && cut < end) {
                const leftDist = cut - start;
                const rightDist = end - cut;
                cut = rightDist <= leftDist ? end : start;
            }
        }
        cuts[i] = Math.min(Math.max(cut, 1), length - 1);
    }

    cuts.sort((a, b) => a - b);
    for (let i = 1; i < cuts.length; i++) {
        if (cuts[i] <= cuts[i - 1] + 1) {
            cuts[i] = cuts[i - 1] + 1;
        }
    }

    return cuts.map(c => Math.min(c, length - 1));
}

async function detectTextRegionsForImage(image, imageIndex) {
    if (!image || !Tesseract || !Tesseract.recognize) {
        textRegionsByImage[imageIndex] = [];
        return;
    }

    const cache = textRegionsByImage[imageIndex];
    if (cache && cache.length > 0) {
        return;
    }

    try {
        const result = await Tesseract.recognize(image, 'eng');
        const regions = result.data.words.map(word => ({
            x: word.bbox.x0,
            y: word.bbox.y0,
            width: word.bbox.x1 - word.bbox.x0,
            height: word.bbox.y1 - word.bbox.y0
        }));
        textRegionsByImage[imageIndex] = regions;
    } catch (error) {
        console.warn('Text-Erkennung fehlgeschlagen:', error);
        textRegionsByImage[imageIndex] = [];
    }
}

/**
 * shuffleArray(array)
 * Mischt ein Array zufällig (Fisher-Yates)
 */
function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

// ============================================
// 9. FUNKTIONEN: DOWNLOAD
// ============================================

/**
 * downloadResultImage()
 * Lädt das Result-Canvas als JPG herunter
 */
function downloadResultImage() {
    const link = document.createElement('a');
    link.href = canvasResultUpload.toDataURL('image/jpeg', 0.95);
    link.download = `jungle-slicer-result-${downloadCounter}.jpg`;
    downloadCounter += 1;
    link.click();
}

// ============================================
// 10. FUNKTIONEN: RESET
// ============================================

/**
 * resetApp()
 * Setzt die App auf den Ausgangszustand zurück
 */
function resetApp() {
    // Verstecke alle Sections
    previewSectionUpload.style.display = 'none';
    controlsSectionUpload.style.display = 'none';
    resultSectionUpload.style.display = 'none';
    
    // Reset Variablen
    loadedImages = [null, null, null];
    imagePieces = [];
    allImagePieces = [];
    textRegionsByImage = [null, null, null];
    lastShuffledPieces = null;
    lastDrawConfig = null;
    if (btnRandomizeColors) btnRandomizeColors.disabled = true;
    
    // Reset File Inputs
    fileInputs.forEach(input => {
        input.value = '';
    });
    
    // Canvas leeren und verstecken
    canvasOriginals.forEach((canvas, index) => {
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        previewItems[index].style.display = 'none';
    });
    
    canvasResultUpload.getContext('2d').clearRect(0, 0, canvasResultUpload.width, canvasResultUpload.height);
}

// ============================================
// UPDATE SIZE INFO
// ============================================

/**
 * updateSizeInfo()
 * Aktualisiert das Size-Info-Label mit dem aktuellen Format und Seitenverhältnis
 */
function updateSizeInfo() {
    const curUnit = unitSelect && unitSelect.value ? unitSelect.value : 'mm';
    const w = parseFloat(outputWidthInput.value) || 0;
    const h = parseFloat(outputHeightInput.value) || 0;
    if (curUnit === 'mm') {
        // show mm and px conversion
        const pxW = mmToPx(w);
        const pxH = mmToPx(h);
        sizeInfoLabel.textContent = `Aktuelles Format: ${w}×${h} mm (${pxW}×${pxH} px)`;
    } else {
        // px
        const mmW = pxToMm(w);
        const mmH = pxToMm(h);
        sizeInfoLabel.textContent = `Aktuelles Format: ${w}×${h} px (${mmW}×${mmH} mm)`;
    }
}

function mmToPx(mm) {
    return Math.round((mm * DPI) / 25.4);
}

function pxToMm(px) {
    return Math.round((px * 25.4) / DPI);
}

function getOutputPx() {
    const curUnit = unitSelect && unitSelect.value ? unitSelect.value : 'mm';
    const w = parseFloat(outputWidthInput.value) || 0;
    const h = parseFloat(outputHeightInput.value) || 0;
    if (curUnit === 'mm') {
        return { width: mmToPx(w), height: mmToPx(h) };
    }
    return { width: Math.round(w), height: Math.round(h) };
}

// ============================================
// NEW LOOK INTERACTIVE ENHANCEMENTS
// ============================================

// #6 Ripple effect on click
function createRipple(event) {
    if (!document.body.classList.contains('theme-new')) return;
    const target = event.currentTarget;
    const rect = target.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const ripple = document.createElement('span');
    ripple.className = 'theme-ripple';
    ripple.style.width = ripple.style.height = `${size}px`;
    ripple.style.left = `${event.clientX - rect.left - size / 2}px`;
    ripple.style.top = `${event.clientY - rect.top - size / 2}px`;
    target.appendChild(ripple);
    ripple.addEventListener('animationend', () => ripple.remove());
}

document.querySelectorAll('.btn, .about-btn, .preset-simple, .dropzone').forEach(el => {
    el.addEventListener('click', createRipple);
});

// #5 Hover-tilt 3D on dropzones (mouse-tracking)
document.querySelectorAll('.dropzone').forEach(zone => {
    zone.addEventListener('mousemove', (e) => {
        if (!document.body.classList.contains('theme-new')) return;
        const rect = zone.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        zone.style.transform = `perspective(600px) rotateX(${(y * -8).toFixed(2)}deg) rotateY(${(x * 8).toFixed(2)}deg)`;
    });
    zone.addEventListener('mouseleave', () => {
        zone.style.transform = '';
    });
});

// #7 Drag particle helper
function spawnDragParticle(dropzone) {
    const particle = document.createElement('span');
    particle.className = 'theme-drag-particle';
    particle.style.left = `${Math.random() * 90}%`;
    particle.style.setProperty('--drift', `${(Math.random() - 0.5) * 40}px`);
    dropzone.appendChild(particle);
    particle.addEventListener('animationend', () => particle.remove());
}

console.log('✅ Jungle Slicer Script geladen!');
