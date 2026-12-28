const drawingCanvas = document.getElementById('drawingCanvas');
const ctx = drawingCanvas.getContext('2d');
const templateImage = document.getElementById('templateImage');
const canvasContainer = document.getElementById('canvasContainer');

const penColorInput = document.getElementById('penColor');
const penThicknessInput = document.getElementById('penThickness');
const thicknessValueSpan = document.getElementById('thicknessValue');
const penToolBtn = document.getElementById('penToolBtn');
const eraserToolBtn = document.getElementById('eraserToolBtn');
const arrowToolBtn = document.getElementById('arrowToolBtn');
const textToolBtn = document.getElementById('textToolBtn');
const textOptionsPanel = document.getElementById('textOptionsPanel');
const textSizeInput = document.getElementById('textSize');
const textSizeValue = document.getElementById('textSizeValue');
const textBorderBtn = document.getElementById('textBorderBtn');
const textBorderColorInput = document.getElementById('textBorderColor');
const textBorderWidthInput = document.getElementById('textBorderWidth');
const textBorderWidthValue = document.getElementById('textBorderWidthValue');

const resetDrawingBtn = document.getElementById('resetDrawingBtn');
const resetIconsBtn = document.getElementById('resetIconsBtn');
const resetAllBtn = document.getElementById('resetAllBtn');

const stickerTray = document.getElementById('stickerTray');
const attackerStickersContainer = document.getElementById('attackerStickersContainer');
const defenderStickersContainer = document.getElementById('defenderStickersContainer');
const attackerGadgetsContainer = document.getElementById('attackerGadgetsContainer');
const defenderGadgetsContainer = document.getElementById('defenderGadgetsContainer');

const imageUploadInput = document.getElementById('imageUpload');
const uploadImageBtn = document.getElementById('uploadImageBtn');
const templateSelect = document.getElementById('templateSelect');
const blueprintSelect = document.getElementById('blueprintSelect');
const infoMessageBox = document.getElementById('infoMessageBox');

const confirmationModal = document.getElementById('confirmationModal');
const confirmationMessage = document.getElementById('confirmationMessage');
const confirmYesBtn = document.getElementById('confirmYes');
const confirmNoBtn = document.getElementById('confirmNo');

const stickerBorderColorInput = document.getElementById('stickerBorderColor');
const stickerBorderWidthInput = document.getElementById('stickerBorderWidth');
const stickerBorderWidthValue = document.getElementById('stickerBorderWidthValue');
const gadgetEditor = document.getElementById('gadgetEditor');
const gadgetEditorTitle = document.getElementById('gadgetEditorTitle');
const gadgetColorInput = document.getElementById('gadgetColor');
const gadgetStrokeInput = document.getElementById('gadgetStroke');
const gadgetStrokeOptions = document.getElementById('gadgetStrokeOptions');
const gadgetStrokeColorInput = document.getElementById('gadgetStrokeColor');
const gadgetStrokeWidthInput = document.getElementById('gadgetStrokeWidth');
const gadgetWidthInput = document.getElementById('gadgetWidth');
const gadgetHeightInput = document.getElementById('gadgetHeight');
const gadgetRotationInput = document.getElementById('gadgetRotation');

// floor controls
const floorControls = document.getElementById('floorControls');
const prevFloorBtn = document.getElementById('prevFloorBtn');
const nextFloorBtn = document.getElementById('nextFloorBtn');
const currentFloorNameSpan = document.getElementById('currentFloorName');
const currentCanvasSelectionSpan = document.getElementById('currentCanvasSelection');

let isDrawing = false;
let isErasing = false;
let isArrowToolActive = false; // State for arrow tool
let isTextToolActive = false;
let lastX = 0; // Used for continuous drawing (pen/eraser)
let lastY = 0; // Used for continuous drawing (pen/eraser)

// New variables for arrow drawing start and current/final end points
let arrowStartX = 0;
let arrowStartY = 0;
let arrowEndX = 0;
let arrowEndY = 0;

let currentPenColor = penColorInput.value;
let currentPenThickness = parseInt(penThicknessInput.value);

let droppedStickers = []; // Array to store dropped sticker elements for reset
let selectedImage = null;
let selectedSticker = null;
const selectedStickers = new Set();
let selectedText = null;
const selectedTextElements = new Set();
const stickerUndoStack = [];
const stickerUndoMemoryCosts = [];
let stickerUndoMemoryBytes = 0;
let copiedMapItem = null;
let pasteCount = 0;
let drawingUndoState = null;
let didDraw = false;
let isTextBorderActive = false;
let currentTextBorderColor = textBorderColorInput.value;
let currentTextBorderWidth = parseInt(textBorderWidthInput.value, 10);
let nextStickerStrokeFilterId = 0;

// Variable to store the function to execute after confirmation
let pendingResetAction = null;

// Stores the current canvas state for clearing temporary drawings (like arrow previews)
let canvasState = null;

// Map and floor tracking variables
let currentMapId = 'placeholder'; // Stores the ID of the currently selected map group
let currentFloorIndex = 0; // Stores the index of the current floor for that map
const mapFloorStates = new Map();
const lastFloorIndices = new Map();
const lastBlueprintFloorIndices = new Map();
let hasLoadedMapFloor = false;
let currentMapSelector = 'map';

// Sticker placement variables
let lastKnownMouseX = 0;
let lastKnownMouseY = 0;

// --- Utility Functions ---

/**
 * Displays a temporary info message to the user.
 * @param {string} message - The message to display.
 * @param {number} duration - How long to display the message in milliseconds.
 */
function showInfoMessage(message, duration = 500) {
    infoMessageBox.textContent = message;
    infoMessageBox.style.display = 'block';
    setTimeout(() => {
        infoMessageBox.style.display = 'none';
    }, duration);
}

/**
 * Shows a confirmation modal.
 * @param {string} message - The message to display in the modal.
 * @param {function} onConfirm - Callback function to execute if user confirms.
 */
function showConfirmation(message, onConfirm) {
    confirmationMessage.textContent = message;
    pendingResetAction = onConfirm; // Store the action to be performed
    confirmationModal.style.display = 'flex'; // Show the modal
}

function getSelectedMapItems() {
    return [...selectedStickers, ...selectedTextElements];
}

function getSelectedMapItemPositions() {
    return getSelectedMapItems().map(element => ({
        element,
        left: element.offsetLeft,
        top: element.offsetTop
    }));
}

function moveSelectedMapItems(startPositions, deltaX, deltaY) {
    if (!startPositions.length) return;
    const minDeltaX = Math.max(...startPositions.map(({ left }) => -left));
    const maxDeltaX = Math.min(...startPositions.map(({ element, left }) =>
        Math.max(0, canvasContainer.clientWidth - element.offsetWidth) - left
    ));
    const minDeltaY = Math.max(...startPositions.map(({ top }) => -top));
    const maxDeltaY = Math.min(...startPositions.map(({ element, top }) =>
        Math.max(0, canvasContainer.clientHeight - element.offsetHeight) - top
    ));
    const boundedDeltaX = Math.max(minDeltaX, Math.min(deltaX, maxDeltaX));
    const boundedDeltaY = Math.max(minDeltaY, Math.min(deltaY, maxDeltaY));

    startPositions.forEach(({ element, left, top }) => {
        element.style.left = `${left + boundedDeltaX}px`;
        element.style.top = `${top + boundedDeltaY}px`;
    });
}

function recordSelectedMapItemMoveUndo(startPositions) {
    const movedItems = startPositions.filter(({ element, left, top }) =>
        element.offsetLeft !== left || element.offsetTop !== top
    );
    if (!movedItems.length) return;
    recordStickerUndo(() => {
        movedItems.forEach(({ element, left, top }) => {
            element.style.left = `${left}px`;
            element.style.top = `${top}px`;
        });
    });
}

// --- Canvas Sizing and Resizing ---

/**
 * Adjusts the canvas size to match its container.
 * This is crucial for responsiveness and correct drawing.
 */
function resizeCanvas() {
    const containerWidth = canvasContainer.offsetWidth;
    const containerHeight = canvasContainer.offsetHeight;

    drawingCanvas.width = containerWidth;
    drawingCanvas.height = containerHeight;

    // When resizing, we lose the drawing content.
    // If we had a complex drawing history, we'd redraw it here.
    // For this simple app, we'll clear it on resize.
    ctx.clearRect(0, 0, drawingCanvas.width, drawingCanvas.height);
    // Reapply drawing settings
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Initialize lastKnownMouseX and Y to the center of the canvas
    lastKnownMouseX = drawingCanvas.width / 2;
    lastKnownMouseY = drawingCanvas.height / 2;
}

// Initial canvas resize and add event listener for window resize
resizeCanvas();
window.addEventListener('resize', resizeCanvas);
window.addEventListener('load', resizeCanvas); // Ensure canvas is correctly sized on load

// --- Drawing Functionality ---

/**
 * Draws an arrowhead at the end of a line.
 * @param {CanvasRenderingContext2D} context - The canvas rendering context.
 * @param {number} fromX - Starting X coordinate of the line.
 * @param {number} fromY - Starting Y coordinate of the line.
 * @param {number} toX - Ending X coordinate of the line (where the arrow points).
 * @param {number} toY - Ending Y coordinate of the line (where the arrow points).
 * @param {number} arrowHeadSize - Size of the arrowhead.
 */
function drawArrowhead(context, fromX, fromY, toX, toY, arrowHeadSize) {
    context.beginPath();
    context.moveTo(fromX, fromY);
    context.lineTo(toX, toY);

    const angle = Math.atan2(toY - fromY, toX - fromX);
    // Draw the two lines for the arrowhead
    context.lineTo(toX - arrowHeadSize * Math.cos(angle - Math.PI / 6), toY - arrowHeadSize * Math.sin(angle - Math.PI / 6));
    context.moveTo(toX, toY); // Move back to the tip
    context.lineTo(toX - arrowHeadSize * Math.cos(angle + Math.PI / 6), toY - arrowHeadSize * Math.sin(angle + Math.PI / 6));
    context.stroke();
}

function addMapText(left, top, textData = null) {
    const textElement = document.createElement('div');
    textElement.className = 'map-text';
    textElement.contentEditable = textData?.focus === false ? 'false' : 'true';
    textElement.spellcheck = false;
    textElement.setAttribute('role', 'textbox');
    textElement.setAttribute('aria-label', 'Map text');
    textElement.style.left = `${left}px`;
    textElement.style.top = `${top}px`;
    textElement.textContent = textData?.text || '';
    textElement.style.color = textData?.color || currentPenColor;
    textElement.dataset.textColor = textData?.color || currentPenColor;
    textElement.style.fontSize = `${textData?.fontSize || textSizeInput.value}px`;
    textElement.dataset.borderEnabled = String(textData?.borderEnabled ?? isTextBorderActive);
    textElement.dataset.borderColor = textData?.borderColor || currentTextBorderColor;
    textElement.dataset.borderWidth = String(textData?.borderWidth || currentTextBorderWidth);
    applyTextBorder(textElement);
    canvasContainer.appendChild(textElement);
    droppedStickers.push(textElement);
    selectPlacedText(textElement);
    if (textData?.focus !== false) textElement.focus();
    recordStickerUndo(() => {
        const index = droppedStickers.indexOf(textElement);
        if (index !== -1) droppedStickers.splice(index, 1);
        removePlacedElement(textElement);
    });

    textElement.addEventListener('blur', () => {
        textElement.contentEditable = 'false';
        if (!textElement.textContent.trim()) {
            deleteSticker(textElement, false);
        }
    });

    let activePointerId = null;
    let isDragging = false;
    let suppressedDragClick = null;
    let startX = 0;
    let startY = 0;
    let startPositions = [];

    textElement.addEventListener('pointerdown', (event) => {
        if (event.button !== 0) return;
        if (event.ctrlKey) {
            event.preventDefault();
            selectPlacedText(textElement, true);
            return;
        }
        selectPlacedText(textElement, false, selectedTextElements.has(textElement));
        activePointerId = event.pointerId;
        textElement.setPointerCapture(activePointerId);
        isDragging = false;
        startX = event.clientX;
        startY = event.clientY;
        startPositions = getSelectedMapItemPositions();
    });

    textElement.addEventListener('pointermove', (event) => {
        if (event.pointerId !== activePointerId) return;
        const deltaX = event.clientX - startX;
        const deltaY = event.clientY - startY;
        if (!isDragging && Math.hypot(deltaX, deltaY) < 5) return;
        if (!isDragging) {
            isDragging = true;
            textElement.classList.add('dragging-text');
            if (document.activeElement === textElement) {
                textElement.blur();
            } else {
                textElement.contentEditable = 'false';
            }
        }
        moveSelectedMapItems(startPositions, deltaX, deltaY);
    });

    const finishTextDrag = (event) => {
        if (event.pointerId !== activePointerId) return;
        if (isDragging && event.type === 'pointerup') {
            suppressedDragClick = {
                expiresAt: performance.now() + 250,
                x: event.clientX,
                y: event.clientY
            };
            recordSelectedMapItemMoveUndo(startPositions);
        }
        activePointerId = null;
        if (isDragging) {
            textElement.classList.remove('dragging-text');
        }
        isDragging = false;
        startPositions = [];
    };
    textElement.addEventListener('pointerup', finishTextDrag);
    textElement.addEventListener('pointercancel', finishTextDrag);
    textElement.addEventListener('click', (event) => {
        if (event.ctrlKey) return;
        if (suppressedDragClick) {
            const isDragClick = performance.now() < suppressedDragClick.expiresAt &&
                Math.hypot(event.clientX - suppressedDragClick.x, event.clientY - suppressedDragClick.y) < 5;
            suppressedDragClick = null;
            if (isDragClick) {
                event.preventDefault();
                return;
            }
        }
        if (event.detail > 1) return;
        textElement.contentEditable = 'true';
        textElement.focus();

        let caretRange = document.caretRangeFromPoint?.(event.clientX, event.clientY);
        if (!caretRange && document.caretPositionFromPoint) {
            const caretPosition = document.caretPositionFromPoint(event.clientX, event.clientY);
            if (caretPosition) {
                caretRange = document.createRange();
                caretRange.setStart(caretPosition.offsetNode, caretPosition.offset);
                caretRange.collapse(true);
            }
        }
        if (caretRange && textElement.contains(caretRange.startContainer)) {
            const selection = window.getSelection();
            selection.removeAllRanges();
            selection.addRange(caretRange);
        }
    });
    textElement.addEventListener('dblclick', (event) => {
        event.stopPropagation();
        deleteSticker(textElement);
    });
}

/**
 * Handles the start of a drawing/sticker interaction.
 * @param {MouseEvent|TouchEvent} e - The event.
 */
function startDrawing(e) {
    const rect = drawingCanvas.getBoundingClientRect();
    const clientX = e.clientX || (e.touches && e.touches[0] ? e.touches[0].clientX : undefined);
    const clientY = e.clientY || (e.touches && e.touches[0] ? e.touches[0].clientY : undefined);

    if (clientX === undefined || clientY === undefined) return;

    const currentCanvasX = clientX - rect.left;
    const currentCanvasY = clientY - rect.top;

    if (isTextToolActive) {
        addMapText(currentCanvasX, currentCanvasY);
        return;
    }

    // If clicking on an existing dropped sticker, prevent drawing tools from activating
    if (e.target.classList.contains('dropped-sticker')) {
        isDrawing = false;
        return;
    }

    isDrawing = true;
    drawingUndoState = ctx.getImageData(0, 0, drawingCanvas.width, drawingCanvas.height);
    didDraw = false;
    ctx.lineWidth = currentPenThickness;
    ctx.strokeStyle = currentPenColor; // Set color for all drawing types initially

    if (isArrowToolActive) {
        arrowStartX = currentCanvasX; // Store the exact start point for the arrow
        arrowStartY = currentCanvasY;
        // Save the current state of the canvas before any temporary arrow preview is drawn
        // This allows us to clear only the preview without affecting previous drawings.
        canvasState = ctx.getImageData(0, 0, drawingCanvas.width, drawingCanvas.height);
    } else if (isErasing) {
        ctx.globalCompositeOperation = 'destination-out'; // This makes new drawing operations transparent
        ctx.strokeStyle = 'rgba(0,0,0,1)'; // Color doesn't matter for destination-out
        ctx.lineWidth = currentPenThickness * 8; // Make eraser thicker
        ctx.beginPath(); // Start a new path for eraser
        ctx.moveTo(currentCanvasX, currentCanvasY);
    } else { // Pen tool
        ctx.globalCompositeOperation = 'source-over'; // Default drawing mode
        ctx.beginPath(); // Start a new path for pen
        ctx.moveTo(currentCanvasX, currentCanvasY);
        lastX = currentCanvasX; // Initialize lastX, lastY for continuous pen drawing
        lastY = currentCanvasY;
    }
}

/**
 * Continues the drawing/erasing/arrow operation.
 * @param {MouseEvent|TouchEvent} e - The event.
 */
function draw(e) {
    if (!isDrawing) return;
    didDraw = true;

    const rect = drawingCanvas.getBoundingClientRect();
    const currentCanvasX = (e.clientX || e.touches[0].clientX) - rect.left;
    const currentCanvasY = (e.clientY || e.touches[0].clientY) - rect.top;

    if (isArrowToolActive) {
        // Restore canvas to the state before the arrow preview started
        if (canvasState) {
            ctx.putImageData(canvasState, 0, 0);
        }
        // Draw new temporary arrow preview
        drawArrowhead(ctx, arrowStartX, arrowStartY, currentCanvasX, currentCanvasY, 10); // 15 is arbitrary arrow head size
    } else { // Pen or Eraser
        ctx.lineTo(currentCanvasX, currentCanvasY);
        ctx.stroke();
        lastX = currentCanvasX; // Update lastX, lastY for continuous drawing
        lastY = currentCanvasY;
    }
}

/**
 * Ends the drawing/erasing/arrow operation (on mouseup/touchend).
 * @param {MouseEvent|TouchEvent} e - The event that ended the drawing.
 */
function stopDrawing(e) {
    if (!isDrawing) return; // Only process if drawing was active

    if (isArrowToolActive) {
        // Ensure final coordinates are captured from the event that stopped drawing
        const rect = drawingCanvas.getBoundingClientRect();
        let finalX = (e.clientX || (e.changedTouches && e.changedTouches[0] && e.changedTouches[0].clientX)) - rect.left;
        let finalY = (e.clientY || (e.changedTouches && e.changedTouches[0] && e.changedTouches[0].clientY)) - rect.top;

        // Fallback for cases where event might not have final coordinates (e.g., rapid release off canvas)
        if (isNaN(finalX) || isNaN(finalY)) {
            finalX = arrowEndX; // Use the last known point from 'draw'
            finalY = arrowEndY;
        }

        // Clear the temporary arrow preview before drawing the final one
        if (canvasState) {
            ctx.putImageData(canvasState, 0, 0);
        }
        // Draw the final arrow with an arrowhead
        drawArrowhead(ctx, arrowStartX, arrowStartY, finalX, finalY, 10);
    }

    if (didDraw && drawingUndoState) {
        const previousCanvas = drawingUndoState;
        recordStickerUndo(() => {
            if (drawingCanvas.width === previousCanvas.width && drawingCanvas.height === previousCanvas.height) {
                ctx.putImageData(previousCanvas, 0, 0);
            }
        }, previousCanvas.data.byteLength);
    }
    isDrawing = false;
    ctx.globalCompositeOperation = 'source-over'; // Always reset globalCompositeOperation
    canvasState = null; // Clear the saved canvas state
    drawingUndoState = null;
    didDraw = false;
    arrowStartX = 0; // Reset arrow start points
    arrowStartY = 0;
    arrowEndX = 0; // Reset arrow end points
    arrowEndY = 0;
}

/**
 * Cancels any ongoing drawing operation (e.g., on mouseout or touchcancel).
 * This clears temporary previews without drawing a final shape.
 */
function cancelDrawing() {
    if (isDrawing) { // Only do something if a drawing was in progress
        if (isArrowToolActive && canvasState) {
            ctx.putImageData(canvasState, 0, 0); // Restore canvas to clear the temporary arrow
        }
        isDrawing = false;
        ctx.globalCompositeOperation = 'source-over'; // Always reset globalCompositeOperation
        canvasState = null; // Clear the saved canvas state
        drawingUndoState = null;
        didDraw = false;
        arrowStartX = 0;
        arrowStartY = 0;
        arrowEndX = 0;
        arrowEndY = 0;
    }
}

// Add drawing event listeners to the drawing canvas
drawingCanvas.addEventListener('mousedown', startDrawing);
drawingCanvas.addEventListener('mousemove', draw);
drawingCanvas.addEventListener('mouseup', stopDrawing);
drawingCanvas.addEventListener('mouseout', cancelDrawing); // Use cancelDrawing for mouseout

// Handle touch events for drawing
drawingCanvas.addEventListener('touchstart', (e) => {
    e.preventDefault(); // Prevent scrolling
    startDrawing(e); // Pass the original event object
}, { passive: false });

drawingCanvas.addEventListener('touchmove', (e) => {
    e.preventDefault(); // Prevent scrolling
    draw(e); // Pass the original event object
}, { passive: false });

drawingCanvas.addEventListener('touchend', stopDrawing);
drawingCanvas.addEventListener('touchcancel', cancelDrawing); // Use cancelDrawing for touchcancel


// --- Tool Controls ---

function setActiveTool(toolBtn, isPen, isEraser, isArrow, isText = false) {
    // List all tool buttons to iterate
    const allToolButtons = [penToolBtn, eraserToolBtn, arrowToolBtn, textToolBtn];

    // Remove all specific active background colors and borders from all buttons
    allToolButtons.forEach(btn => {
        btn.classList.remove(
            'bg-green-600', 'bg-blue-600', 'bg-yellow-600', 'bg-purple-600'
        );
        // Add the base inactive background color and transparent border
        btn.classList.add('bg-gray-800');
    });

    // Apply active styles to the selected tool
    if (toolBtn) {
        // Remove inactive background and transparent border from selected button
        toolBtn.classList.remove('bg-gray-800');
        
        // Add the specific active background color and matching border
        if (isPen) {
            toolBtn.classList.add('bg-green-600');
        } else if (isArrow) {
            toolBtn.classList.add('bg-blue-600');
        } else if (isEraser) {
            toolBtn.classList.add('bg-yellow-600');
        } else if (isText) {
            toolBtn.classList.add('bg-purple-600');
        }
    }

    isDrawing = false; // Ensure drawing is reset when changing tools
    isErasing = isEraser;
    isArrowToolActive = isArrow; // Set arrow tool state
    isTextToolActive = isText;
    textOptionsPanel.hidden = !isText;
    canvasState = null; // Clear any active canvas state when tool changes
    arrowStartX = 0;
    arrowStartY = 0;
    arrowEndX = 0;
    arrowEndY = 0;

    // Clear any active sticker highlight in the tray.
    document.querySelectorAll('.selected-sticker-in-tray').forEach(el => {
        el.classList.remove('selected-sticker-in-tray');
    });
}

penColorInput.addEventListener('input', (e) => {
    currentPenColor = e.target.value;
    if (selectedText) {
        selectedText.style.color = currentPenColor;
        selectedText.dataset.textColor = currentPenColor;
    }
});

penThicknessInput.addEventListener('input', (e) => {
    currentPenThickness = parseInt(e.target.value);
    thicknessValueSpan.textContent = `${currentPenThickness}px`;
});

textSizeInput.addEventListener('input', () => {
    textSizeValue.textContent = `${textSizeInput.value}px`;
    if (selectedText) {
        selectedText.style.fontSize = `${textSizeInput.value}px`;
    }
});

function applyTextBorder(textElement) {
    const borderEnabled = textElement.dataset.borderEnabled === 'true';
    const borderColor = textElement.dataset.borderColor || currentTextBorderColor;
    const borderWidth = parseInt(textElement.dataset.borderWidth, 10) || currentTextBorderWidth;
    textElement.style.webkitTextStroke = `${borderEnabled ? borderWidth : 0}px ${borderColor}`;
    textElement.style.paintOrder = 'stroke fill';
}

function updateTextBorderButton() {
    textBorderBtn.classList.toggle('bg-purple-600', isTextBorderActive);
    textBorderBtn.classList.toggle('bg-gray-700', !isTextBorderActive);
    textBorderBtn.setAttribute('aria-pressed', String(isTextBorderActive));
}

textBorderBtn.addEventListener('click', () => {
    isTextBorderActive = !isTextBorderActive;
    if (selectedText) {
        selectedText.dataset.borderEnabled = String(isTextBorderActive);
        applyTextBorder(selectedText);
    }
    updateTextBorderButton();
});

textBorderColorInput.addEventListener('input', () => {
    currentTextBorderColor = textBorderColorInput.value;
    if (selectedText) {
        selectedText.dataset.borderColor = currentTextBorderColor;
        applyTextBorder(selectedText);
    }
});

textBorderWidthInput.addEventListener('input', () => {
    currentTextBorderWidth = parseInt(textBorderWidthInput.value, 10);
    textBorderWidthValue.textContent = `${currentTextBorderWidth}px`;
    if (selectedText) {
        selectedText.dataset.borderWidth = String(currentTextBorderWidth);
        applyTextBorder(selectedText);
    }
});

penToolBtn.addEventListener('click', () => {
    setActiveTool(penToolBtn, true, false, false);
    // showInfoMessage('Pen tool selected.');
});

eraserToolBtn.addEventListener('click', () => {
    setActiveTool(eraserToolBtn, false, true, false);
    // showInfoMessage('Eraser tool selected.');
});

arrowToolBtn.addEventListener('click', () => { // Arrow tool click handler
    setActiveTool(arrowToolBtn, false, false, true);
    // showInfoMessage('Arrow tool selected.');
});

textToolBtn.addEventListener('click', () => {
    setActiveTool(textToolBtn, false, false, false, true);
    addMapText(lastKnownMouseX, lastKnownMouseY);
});

// Initialize tool button states
setActiveTool(penToolBtn, true, false, false); // Pen is default

// --- Reset Functions ---

// Modified reset button handlers to include confirmation
resetDrawingBtn.addEventListener('click', () => {
    showConfirmation('Are you sure you want to reset your drawing?', () => {
        ctx.clearRect(0, 0, drawingCanvas.width, drawingCanvas.height);
        showInfoMessage('Drawing cleared!');
    });
});

resetIconsBtn.addEventListener('click', () => {
    showConfirmation('Are you sure you want to remove all icons, images, and text?', () => {
        clearStickerUndoHistory();
        copiedMapItem = null;
        droppedStickers.forEach(sticker => {
            removePlacedElement(sticker);
        });
        droppedStickers = [];
        showInfoMessage('All icons, images, and text removed!');
    });
});

resetAllBtn.addEventListener('click', () => {
    showConfirmation('Are you sure you want to reset everything (drawing, icons, images, and text)?', () => {
        clearStickerUndoHistory();
        copiedMapItem = null;
        ctx.clearRect(0, 0, drawingCanvas.width, drawingCanvas.height);
        droppedStickers.forEach(sticker => {
            removePlacedElement(sticker);
        });
        droppedStickers = [];
        selectedImage = null;
        showInfoMessage('All cleared: drawing, icons, images, and text removed!');
    });
});

function removePlacedElement(element) {
    if (element === selectedImage) {
        selectedImage = null;
    }
    if (selectedStickers.delete(element)) {
        element.classList.remove('selected-sticker');
        if (element === selectedSticker) {
            selectedSticker = [...selectedStickers].at(-1) || null;
        }
        updateGadgetEditor();
        if (selectedSticker) {
            stickerBorderColorInput.value = selectedSticker.dataset.borderColor || stickerBorderColorInput.value;
            const borderWidth = selectedSticker.dataset.borderWidth || '2';
            stickerBorderWidthInput.value = borderWidth;
            stickerBorderWidthValue.textContent = `${borderWidth}px`;
        }
    }
    if (selectedTextElements.delete(element)) {
        element.classList.remove('selected-text');
        if (element === selectedText) {
            selectedText = [...selectedTextElements].at(-1) || null;
            if (selectedText) updateTextSelectionControls();
        }
    }
    if (element.dataset.objectUrl) {
        URL.revokeObjectURL(element.dataset.objectUrl);
    }
    element.remove();
}

function clearStickerUndoHistory() {
    stickerUndoStack.length = 0;
    stickerUndoMemoryCosts.length = 0;
    stickerUndoMemoryBytes = 0;
}

function recordStickerUndo(undoAction, memoryCost = 0) {
    stickerUndoStack.push(undoAction);
    stickerUndoMemoryCosts.push(memoryCost);
    stickerUndoMemoryBytes += memoryCost;
    while (stickerUndoStack.length > 100 || stickerUndoMemoryBytes > 32 * 1024 * 1024) {
        stickerUndoStack.shift();
        stickerUndoMemoryBytes -= stickerUndoMemoryCosts.shift();
    }
}

function undoStickerAction() {
    const undoAction = stickerUndoStack.pop();
    stickerUndoMemoryBytes -= stickerUndoMemoryCosts.pop();
    if (undoAction) undoAction();
}

function restoreSticker(element, parent, nextSibling, index) {
    if (nextSibling?.parentNode === parent) {
        parent.insertBefore(element, nextSibling);
    } else {
        parent.appendChild(element);
    }
    droppedStickers.splice(index, 0, element);
    if (element.classList.contains('map-text')) {
        element.contentEditable = 'false';
        selectPlacedText(element);
    }
}

function clonePlacedSticker(source, offset) {
    const clone = document.createElement('div');
    clone.classList.add('sticker-item', 'dropped-sticker');
    clone.dataset.stickerType = source.dataset.stickerType;
    clone.dataset.imageUrl = source.dataset.imageUrl;
    clone.dataset.borderColor = source.dataset.borderColor || stickerBorderColorInput.value;
    clone.dataset.borderWidth = source.dataset.borderWidth || stickerBorderWidthInput.value;
    clone.style.borderColor = source.style.borderColor;
    clone.style.borderWidth = source.style.borderWidth;
    clone.style.width = `${Number.parseFloat(source.style.width) || source.offsetWidth}px`;
    clone.style.height = `${Number.parseFloat(source.style.height) || source.offsetHeight}px`;

    if (source.dataset.colorable === 'true') {
        setColorableStickerStyle(
            clone,
            source.dataset.imageUrl,
            source.dataset.fillColor,
            source.dataset.strokeEnabled === 'true',
            source.dataset.strokeColor,
            source.dataset.strokeWidth
        );
        clone.dataset.label = source.dataset.label;
        clone.dataset.initialWidth = source.dataset.initialWidth;
        clone.dataset.initialHeight = source.dataset.initialHeight;
    } else {
        clone.style.backgroundImage = source.style.backgroundImage;
    }

    const left = Number.parseFloat(source.style.left) || source.offsetLeft;
    const top = Number.parseFloat(source.style.top) || source.offsetTop;
    const maxLeft = Math.max(0, canvasContainer.clientWidth - clone.offsetWidth);
    const maxTop = Math.max(0, canvasContainer.clientHeight - clone.offsetHeight);
    clone.style.left = `${Math.max(0, Math.min(left + offset, maxLeft))}px`;
    clone.style.top = `${Math.max(0, Math.min(top + offset, maxTop))}px`;
    const rotation = Number(source.dataset.rotation || 0);
    clone.dataset.rotation = String(rotation);
    clone.style.transform = `rotate(${rotation}deg)`;
    canvasContainer.appendChild(clone);
    droppedStickers.push(clone);
    makeStickerDraggable(clone);
    selectPlacedSticker(clone);
    recordStickerUndo(() => {
        const index = droppedStickers.indexOf(clone);
        if (index !== -1) droppedStickers.splice(index, 1);
        removePlacedElement(clone);
    });
    return clone;
}

function copyPlacedText(source) {
    copiedMapItem = {
        type: 'text',
        text: source.innerText,
        left: Number.parseFloat(source.style.left) || source.offsetLeft,
        top: Number.parseFloat(source.style.top) || source.offsetTop,
        color: source.dataset.textColor || source.style.color,
        fontSize: Number.parseFloat(source.style.fontSize) || 24,
        borderEnabled: source.dataset.borderEnabled === 'true',
        borderColor: source.dataset.borderColor || '#000000',
        borderWidth: Number.parseInt(source.dataset.borderWidth, 10) || 2
    };
}

function pasteCopiedMapItem() {
    if (!copiedMapItem) return;
    pasteCount += 1;
    if (copiedMapItem.type === 'text') {
        addMapText(copiedMapItem.left + 20 * pasteCount, copiedMapItem.top + 20 * pasteCount, {
            ...copiedMapItem,
            focus: false
        });
    } else {
        clonePlacedSticker(copiedMapItem.element, 20 * pasteCount);
    }
}

function selectPlacedImage(imageElement) {
    clearSelectedMapItems();
    if (selectedImage) {
        selectedImage.classList.remove('selected-image');
    }
    selectedImage = imageElement;
    selectedImage.classList.add('selected-image');
    gadgetEditor.hidden = true;
    stickerBorderColorInput.value = selectedImage.dataset.borderColor || stickerBorderColorInput.value;
    const borderWidth = selectedImage.dataset.borderWidth || '2';
    stickerBorderWidthInput.value = borderWidth;
    stickerBorderWidthValue.textContent = `${borderWidth}px`;
}

function clearSelectedStickers() {
    selectedStickers.forEach(sticker => sticker.classList.remove('selected-sticker'));
    selectedStickers.clear();
    selectedSticker = null;
    gadgetEditor.hidden = true;
}

function clearSelectedTextElements() {
    selectedTextElements.forEach(textElement => textElement.classList.remove('selected-text'));
    selectedTextElements.clear();
    selectedText = null;
}

function clearSelectedMapItems() {
    clearSelectedStickers();
    clearSelectedTextElements();
}

function selectPlacedSticker(stickerElement, multiSelect = false, preserveGroup = false) {
    if (selectedImage) {
        selectedImage.classList.remove('selected-image');
        selectedImage = null;
    }

    if (!multiSelect && !(preserveGroup && selectedStickers.has(stickerElement))) {
        clearSelectedMapItems();
    }

    if (selectedStickers.has(stickerElement)) {
        if (multiSelect) {
            selectedStickers.delete(stickerElement);
            stickerElement.classList.remove('selected-sticker');
            if (selectedSticker === stickerElement) {
                selectedSticker = [...selectedStickers].at(-1) || null;
            }
        } else {
            selectedSticker = stickerElement;
        }
    } else {
        selectedStickers.add(stickerElement);
        stickerElement.classList.add('selected-sticker');
        selectedSticker = stickerElement;
    }

    if (!selectedSticker) {
        gadgetEditor.hidden = true;
        return;
    }

    stickerBorderColorInput.value = selectedSticker.dataset.borderColor || stickerBorderColorInput.value;
    const borderWidth = selectedSticker.dataset.borderWidth || '2';
    stickerBorderWidthInput.value = borderWidth;
    stickerBorderWidthValue.textContent = `${borderWidth}px`;
    updateGadgetEditor();
}

function updateGadgetEditor() {
    const colorableStickers = [...selectedStickers].filter(sticker => sticker.dataset.colorable === 'true');
    gadgetEditor.hidden = !selectedSticker;
    if (!selectedSticker) return;

    const selectedCount = selectedStickers.size + selectedTextElements.size;
    gadgetEditorTitle.textContent = selectedCount > 1
        ? `${selectedCount} items selected`
        : selectedSticker.dataset.label || 'Icon';
    const colorSource = colorableStickers.includes(selectedSticker) ? selectedSticker : colorableStickers[0];
    gadgetColorInput.disabled = !colorSource;
    gadgetStrokeInput.disabled = !colorSource;
    gadgetStrokeColorInput.disabled = !colorSource;
    gadgetStrokeWidthInput.disabled = !colorSource;
    if (colorSource) {
        gadgetColorInput.value = colorSource.dataset.fillColor || '#ff0000';
        gadgetStrokeInput.checked = colorSource.dataset.strokeEnabled === 'true';
        gadgetStrokeColorInput.value = colorSource.dataset.strokeColor || '#ffffff';
        gadgetStrokeWidthInput.value = colorSource.dataset.strokeWidth || '2';
    } else {
        gadgetStrokeInput.checked = false;
    }
    gadgetStrokeOptions.hidden = !gadgetStrokeInput.checked;
    gadgetWidthInput.value = String(Math.round(selectedSticker.offsetWidth));
    gadgetHeightInput.value = String(Math.round(selectedSticker.offsetHeight));
    gadgetRotationInput.value = String(Math.round(Number(selectedSticker.dataset.rotation || 0)));
}

function setColorableStickerStyle(element, imageUrl, fillColor = '#ff0000', strokeEnabled = false, strokeColor = '#ffffff', strokeWidth = 2) {
    element.classList.add('colorable-sticker');
    element.dataset.colorable = 'true';
    element.dataset.fillColor = fillColor;
    element.dataset.strokeEnabled = String(strokeEnabled);
    element.dataset.strokeColor = strokeColor;
    element.dataset.strokeWidth = String(Math.max(1, Number(strokeWidth) || 2));

    const svgNamespace = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNamespace, 'svg');
    svg.classList.add('colorable-sticker-visual');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true');

    const definitions = document.createElementNS(svgNamespace, 'defs');
    const filter = document.createElementNS(svgNamespace, 'filter');
    filter.id = `sticker-stroke-${++nextStickerStrokeFilterId}`;
    filter.setAttribute('x', '-1');
    filter.setAttribute('y', '-1');
    filter.setAttribute('width', '3');
    filter.setAttribute('height', '3');
    filter.setAttribute('filterUnits', 'objectBoundingBox');
    filter.setAttribute('primitiveUnits', 'userSpaceOnUse');
    filter.setAttribute('color-interpolation-filters', 'sRGB');

    const morphology = document.createElementNS(svgNamespace, 'feMorphology');
    morphology.setAttribute('in', 'SourceAlpha');
    morphology.setAttribute('operator', 'dilate');
    morphology.setAttribute('result', 'expandedAlpha');
    filter.appendChild(morphology);

    const strokeFlood = document.createElementNS(svgNamespace, 'feFlood');
    strokeFlood.dataset.strokeColor = 'true';
    strokeFlood.setAttribute('result', 'strokeColor');
    filter.appendChild(strokeFlood);

    const expandedStroke = document.createElementNS(svgNamespace, 'feComposite');
    expandedStroke.setAttribute('in', 'strokeColor');
    expandedStroke.setAttribute('in2', 'expandedAlpha');
    expandedStroke.setAttribute('operator', 'in');
    expandedStroke.setAttribute('result', 'expandedStroke');
    filter.appendChild(expandedStroke);

    const outsideStroke = document.createElementNS(svgNamespace, 'feComposite');
    outsideStroke.setAttribute('in', 'expandedStroke');
    outsideStroke.setAttribute('in2', 'SourceAlpha');
    outsideStroke.setAttribute('operator', 'out');
    outsideStroke.setAttribute('result', 'outsideStroke');
    filter.appendChild(outsideStroke);

    const fillFlood = document.createElementNS(svgNamespace, 'feFlood');
    fillFlood.dataset.fillColor = 'true';
    fillFlood.setAttribute('result', 'fillColor');
    filter.appendChild(fillFlood);

    const iconFill = document.createElementNS(svgNamespace, 'feComposite');
    iconFill.setAttribute('in', 'fillColor');
    iconFill.setAttribute('in2', 'SourceAlpha');
    iconFill.setAttribute('operator', 'in');
    iconFill.setAttribute('result', 'iconFill');
    filter.appendChild(iconFill);

    const merge = document.createElementNS(svgNamespace, 'feMerge');
    const strokeNode = document.createElementNS(svgNamespace, 'feMergeNode');
    strokeNode.setAttribute('in', 'outsideStroke');
    const fillNode = document.createElementNS(svgNamespace, 'feMergeNode');
    fillNode.setAttribute('in', 'iconFill');
    merge.append(strokeNode, fillNode);
    filter.appendChild(merge);
    definitions.appendChild(filter);
    svg.appendChild(definitions);

    const image = document.createElementNS(svgNamespace, 'image');
    image.setAttribute('x', '0');
    image.setAttribute('y', '0');
    image.setAttribute('width', '100');
    image.setAttribute('height', '100');
    image.setAttribute('preserveAspectRatio', 'none');
    image.setAttribute('href', imageUrl);
    image.setAttribute('filter', `url(#${filter.id})`);
    svg.appendChild(image);
    element.appendChild(svg);
    element.dataset.strokeFilterId = filter.id;
    updateColorableStickerStroke(element, strokeColor, element.dataset.strokeWidth);
}

function updateColorableStickerStroke(element, strokeColor, strokeWidth) {
    const filter = element.querySelector(`#${element.dataset.strokeFilterId}`);
    const width = element.offsetWidth || parseFloat(element.style.width) || 100;
    const height = element.offsetHeight || parseFloat(element.style.height) || 100;
    const radius = element.dataset.strokeEnabled === 'true' ? Number(strokeWidth) || 2 : 0;
    const radiusX = radius * 100 / width;
    const radiusY = radius * 100 / height;
    filter.querySelector('feMorphology').setAttribute('radius', `${radiusX} ${radiusY}`);
    filter.querySelector('[data-stroke-color]').setAttribute('flood-color', strokeColor);
    filter.querySelector('[data-fill-color]').setAttribute('flood-color', element.dataset.fillColor);
}

function selectPlacedText(textElement, multiSelect = false, preserveGroup = false) {
    if (selectedImage) {
        selectedImage.classList.remove('selected-image');
        selectedImage = null;
    }
    if (!multiSelect && !(preserveGroup && selectedTextElements.has(textElement))) {
        clearSelectedMapItems();
    }

    if (selectedTextElements.has(textElement)) {
        if (multiSelect) {
            selectedTextElements.delete(textElement);
            textElement.classList.remove('selected-text');
            if (selectedText === textElement) {
                selectedText = [...selectedTextElements].at(-1) || null;
            }
        } else {
            selectedText = textElement;
        }
    } else {
        selectedTextElements.add(textElement);
        textElement.classList.add('selected-text');
        selectedText = textElement;
    }

    if (selectedSticker) updateGadgetEditor();
    if (selectedText) updateTextSelectionControls();
}

function updateTextSelectionControls() {
    const textElement = selectedText;
    textSizeInput.value = parseInt(textElement.style.fontSize, 10) || 24;
    textSizeValue.textContent = `${textSizeInput.value}px`;
    currentPenColor = textElement.dataset.textColor || currentPenColor;
    penColorInput.value = currentPenColor;
    isTextBorderActive = textElement.dataset.borderEnabled === 'true';
    currentTextBorderColor = textElement.dataset.borderColor || '#000000';
    currentTextBorderWidth = parseInt(textElement.dataset.borderWidth, 10) || 2;
    textBorderColorInput.value = currentTextBorderColor;
    textBorderWidthInput.value = String(currentTextBorderWidth);
    textBorderWidthValue.textContent = `${currentTextBorderWidth}px`;
    updateTextBorderButton();
}

stickerBorderColorInput.addEventListener('input', () => {
    if (selectedImage) {
        selectedImage.dataset.borderColor = stickerBorderColorInput.value;
        selectedImage.querySelector('img').style.borderColor = stickerBorderColorInput.value;
    } else {
        selectedStickers.forEach(sticker => {
            sticker.dataset.borderColor = stickerBorderColorInput.value;
            sticker.style.borderColor = stickerBorderColorInput.value;
        });
    }
});

gadgetEditor.addEventListener('pointerdown', event => event.stopPropagation());
gadgetEditor.addEventListener('click', event => event.stopPropagation());

gadgetColorInput.addEventListener('input', () => {
    selectedStickers.forEach(sticker => {
        if (sticker.dataset.colorable !== 'true') return;
        sticker.dataset.fillColor = gadgetColorInput.value;
        updateColorableStickerStroke(sticker, sticker.dataset.strokeColor, sticker.dataset.strokeWidth);
    });
});

gadgetStrokeInput.addEventListener('change', () => {
    const enabled = gadgetStrokeInput.checked;
    selectedStickers.forEach(sticker => {
        if (sticker.dataset.colorable !== 'true') return;
        sticker.dataset.strokeEnabled = String(enabled);
        updateColorableStickerStroke(
            sticker,
            sticker.dataset.strokeColor || '#ffffff',
            sticker.dataset.strokeWidth || '2'
        );
    });
    gadgetStrokeOptions.hidden = !enabled;
});

gadgetStrokeColorInput.addEventListener('input', () => {
    selectedStickers.forEach(sticker => {
        if (sticker.dataset.colorable !== 'true') return;
        sticker.dataset.strokeColor = gadgetStrokeColorInput.value;
        updateColorableStickerStroke(sticker, gadgetStrokeColorInput.value, sticker.dataset.strokeWidth || '2');
    });
});

gadgetStrokeWidthInput.addEventListener('input', () => {
    selectedStickers.forEach(sticker => {
        if (sticker.dataset.colorable !== 'true') return;
        sticker.dataset.strokeWidth = gadgetStrokeWidthInput.value;
        updateColorableStickerStroke(sticker, sticker.dataset.strokeColor || '#ffffff', gadgetStrokeWidthInput.value);
    });
});

gadgetWidthInput.addEventListener('input', () => {
    selectedStickers.forEach(sticker => {
        sticker.style.width = `${gadgetWidthInput.value}px`;
        if (sticker.dataset.colorable === 'true') {
            updateColorableStickerStroke(sticker, sticker.dataset.strokeColor, sticker.dataset.strokeWidth);
        }
    });
});

gadgetHeightInput.addEventListener('input', () => {
    selectedStickers.forEach(sticker => {
        sticker.style.height = `${gadgetHeightInput.value}px`;
        if (sticker.dataset.colorable === 'true') {
            updateColorableStickerStroke(sticker, sticker.dataset.strokeColor, sticker.dataset.strokeWidth);
        }
    });
});

gadgetRotationInput.addEventListener('input', () => {
    selectedStickers.forEach(sticker => {
        sticker.dataset.rotation = gadgetRotationInput.value;
        sticker.style.transform = `rotate(${gadgetRotationInput.value}deg)`;
    });
});

stickerBorderWidthInput.addEventListener('input', () => {
    const borderWidth = stickerBorderWidthInput.value;
    stickerBorderWidthValue.textContent = `${borderWidth}px`;
    if (selectedImage) {
        selectedImage.dataset.borderWidth = borderWidth;
        selectedImage.querySelector('img').style.borderWidth = `${borderWidth}px`;
    } else {
        selectedStickers.forEach(sticker => {
            sticker.dataset.borderWidth = borderWidth;
            sticker.style.borderWidth = `${borderWidth}px`;
        });
    }
});

// Confirmation modal button event listeners
confirmYesBtn.addEventListener('click', () => {
    if (pendingResetAction) {
        pendingResetAction(); // Execute the stored action
    }
    confirmationModal.style.display = 'none'; // Hide the modal
    pendingResetAction = null; // Clear the stored action
});

confirmNoBtn.addEventListener('click', () => {
    confirmationModal.style.display = 'none'; // Hide the modal
    pendingResetAction = null; // Clear the stored action
    showInfoMessage('Reset cancelled.');
});

// --- Sticker Drag and Drop & Keyboard Placement ---

let draggedStickerOriginal = null; // Represents the sticker being dragged from the tray

const DEFAULT_SIZE = 30; // Size for all stickers
const OPERATOR_DROPPED_SIZE = 35; // Size for dropped operators

// Sticker data with categories for Attacker, Defender, Attacker Gadgets, Defender Gadgets
const stickerTemplates = [
    // Attacker Operators
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/striker.png', alt: 'Striker', category: 'attacker' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/sledge.png', alt: 'Sledge', category: 'attacker' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/thatcher.png', alt: 'Thatcher', category: 'attacker' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/ash.png', alt: 'Ash', category: 'attacker' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/thermite.png', alt: 'Thermite', category: 'attacker' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/twitch.png', alt: 'Twitch', category: 'attacker' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/montagne.png', alt: 'Montagne', category: 'attacker' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/glaz.png', alt: 'Glaz', category: 'attacker' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/fuze.png', alt: 'Fuze', category: 'attacker' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/blitz.png', alt: 'Blitz', category: 'attacker' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/iq.png', alt: 'IQ', category: 'attacker' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/buck.png', alt: 'Buck', category: 'attacker' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/blackbeard.png', alt: 'Blackbeard', category: 'attacker' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/capitao.png', alt: 'Capitao', category: 'attacker' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/hibana.png', alt: 'Hibana', category: 'attacker' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/jackal.png', alt: 'Jackal', category: 'attacker' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/ying.png', alt: 'Ying', category: 'attacker' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/zofia.png', alt: 'Zofia', category: 'attacker' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/dokkaebi.png', alt: 'Dokkaebi', category: 'attacker' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/lion.png', alt: 'Lion', category: 'attacker' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/finka.png', alt: 'Finka', category: 'attacker' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/maverick.png', alt: 'Maverick', category: 'attacker' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/nomad.png', alt: 'Nomad', category: 'attacker' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/gridlock.png', alt: 'Gridlock', category: 'attacker' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/nokk.png', alt: 'Nokk', category: 'attacker' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/amaru.png', alt: 'Amaru', category: 'attacker' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/kali.png', alt: 'Kali', category: 'attacker' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/iana.png', alt: 'Iana', category: 'attacker' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/ace.png', alt: 'Ace', category: 'attacker' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/zero.png', alt: 'Zero', category: 'attacker' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/flores.png', alt: 'Flores', category: 'attacker' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/osa.png', alt: 'Osa', category: 'attacker' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/sens.png', alt: 'Sens', category: 'attacker' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/grim.png', alt: 'Grim', category: 'attacker' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/brava.png', alt: 'Brava', category: 'attacker' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/ram.png', alt: 'Ram', category: 'attacker' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/deimos.png', alt: 'Deimos', category: 'attacker' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/rauora.png', alt: 'Rauora', category: 'attacker' },
    { type: 'image', url: './img/operator/snake.webp', alt: 'Snake', category: 'attacker' },
    // Defender Operators
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/sentry.png', alt: 'Sentry', category: 'defender' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/smoke.png', alt: 'Smoke', category: 'defender' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/mute.png', alt: 'Mute', category: 'defender' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/castle.png', alt: 'Castle', category: 'defender' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/pulse.png', alt: 'Pulse', category: 'defender' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/doc.png', alt: 'Doc', category: 'defender' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/rook.png', alt: 'Rook', category: 'defender' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/kapkan.png', alt: 'Kapkan', category: 'defender' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/tachanka.png', alt: 'Tachanka', category: 'defender' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/jager.png', alt: 'Jager', category: 'defender' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/bandit.png', alt: 'Bandit', category: 'defender' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/frost.png', alt: 'Frost', category: 'defender' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/valkyrie.png', alt: 'Valkyrie', category: 'defender' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/caveira.png', alt: 'Caveira', category: 'defender' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/echo.png', alt: 'Echo', category: 'defender' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/mira.png', alt: 'Mira', category: 'defender' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/lesion.png', alt: 'Lesion', category: 'defender' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/ela.png', alt: 'Ela', category: 'defender' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/vigil.png', alt: 'Vigil', category: 'defender' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/maestro.png', alt: 'Maestro', category: 'defender' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/alibi.png', alt: 'Alibi', category: 'defender' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/clash.png', alt: 'Clash', category: 'defender' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/kaid.png', alt: 'Kaid', category: 'defender' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/mozzie.png', alt: 'Mozzie', category: 'defender' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/warden.png', alt: 'Warden', category: 'defender' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/goyo.png', alt: 'Goyo', category: 'defender' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/wamai.png', alt: 'Wamai', category: 'defender' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/oryx.png', alt: 'Oryx', category: 'defender' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/melusi.png', alt: 'Melusi', category: 'defender' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/aruni.png', alt: 'Aruni', category: 'defender' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/thunderbird.png', alt: 'Thunderbird', category: 'defender' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/thorn.png', alt: 'Thorn', category: 'defender' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/azami.png', alt: 'Azami', category: 'defender' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/solis.png', alt: 'Solis', category: 'defender' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/fenrir.png', alt: 'Fenrir', category: 'defender' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/tubarao.png', alt: 'Tubarao', category: 'defender' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/skopos.png', alt: 'Skopos', category: 'defender' },
    { type: 'image', url: 'https://r6operators.marcopixel.eu/icons/png/denari.png', alt: 'Denari', category: 'defender' },
    // Attacker Gadgets
    { type: 'image', url: './img/gadget/Drone.webp', alt: 'Drone', category: 'attacker_gadget' },
    { type: 'image', url: './img/gadget/HardBreach.webp', alt: 'Hard Breach', category: 'attacker_gadget' },
    { type: 'image', url: './img/gadget/Rotation.webp', alt: 'Rotation', category: 'attacker_gadget' },
    { type: 'image', url: './img/gadget/Defuser.webp', alt: 'Defuser', category: 'attacker_gadget' },
    { type: 'image', url: './img/gadget/BreachCharge.webp', alt: 'Breach Charge', category: 'attacker_gadget' },
    { type: 'image', url: 'https://staticctf.ubisoft.com/J3yJr34U2pZ2Ieem48Dwy9uqj5PNUQTn/4T4H5EJgUxorucGVtU2pkm/74fef324b89c220ce6426e8097f915b9/Claymore.png', alt: 'Claymore', category: 'attacker_gadget' },
    { type: 'image', url: './img/gadget/FragGrenade.webp', alt: 'Frag Grenade', category: 'attacker_gadget' },
    { type: 'image', url: './img/gadget/HardBreachCharge.webp', alt: 'Hard Breach Charge', category: 'attacker_gadget' },
    { type: 'image', url: './img/gadget/Smoke.webp', alt: 'Smoke', category: 'attacker_gadget' },
    { type: 'image', url: './img/gadget/StunGrenade.webp', alt: 'Stun Grenade', category: 'attacker_gadget' },
    { type: 'image', url: './img/gadget/EMP.webp', alt: 'EMP', category: 'attacker_gadget' },
    { type: 'image', url: 'https://staticctf.ubisoft.com/J3yJr34U2pZ2Ieem48Dwy9uqj5PNUQTn/0114WqhzsMsnvaKc4FypkN/5ebb9b86e216a2d9e6b2ea01eb3346e8/Breaching-Rounds.png', alt: 'Breaching Rounds', category: 'attacker_gadget' },
    { type: 'image', url: 'https://staticctf.ubisoft.com/J3yJr34U2pZ2Ieem48Dwy9uqj5PNUQTn/3YaoPPUbFYeVSCemdj57EL/a4a4a8c0a935640f7d9a1d1ea82bc48c/Cluster-Charge.png', alt: 'Cluster Charge', category: 'attacker_gadget' },
    { type: 'image', url: 'https://staticctf.ubisoft.com/J3yJr34U2pZ2Ieem48Dwy9uqj5PNUQTn/5ur3NZUGos3i2HR8f0HIzj/46cf23c97453ebfedeaa42a1088ff32f/Tactical-Crossbow.png', alt: 'Tactical Crossbow', category: 'attacker_gadget' },
    { type: 'image', url: 'https://staticctf.ubisoft.com/J3yJr34U2pZ2Ieem48Dwy9uqj5PNUQTn/1elqIEWJ6XsXKAbMNd0Cai/0b4c0591bad284d957e652cdae0b706b/KS79-Lifeline.png', alt: 'Lifeline', category: 'attacker_gadget' },
    { type: 'image', url: './img/gadget/Nomad.webp', alt: 'Nomad', category: 'attacker_gadget' },
    { type: 'image', url: 'https://staticctf.ubisoft.com/J3yJr34U2pZ2Ieem48Dwy9uqj5PNUQTn/QGVvmZeZ91FC2X4mvMzgn/601fa45e635872aea31f15ffebb9c366/Trax-Stingers.png', alt: 'Trax Stingers', category: 'attacker_gadget' },
    { type: 'image', url: './img/gadget/Zero.webp', alt: 'Zero', category: 'attacker_gadget' },
    { type: 'image', url: 'https://staticctf.ubisoft.com/J3yJr34U2pZ2Ieem48Dwy9uqj5PNUQTn/1z7eSI5D8IRIOHi0PJu4yq/3c4a273098a840957a248583f73fa8ff/r6s-operator-ability-flores.png', alt: 'Flores', category: 'attacker_gadget' },
    { type: 'image', url: 'https://staticctf.ubisoft.com/J3yJr34U2pZ2Ieem48Dwy9uqj5PNUQTn/71VBmyDtBAx788WnNJfEgo/1e6d78a81f8dc381bf4244b87970038f/r6s-operator-ability-osa.png', alt: 'Osa', category: 'attacker_gadget' },
    { type: 'image', url: './img/gadget/Grim.webp', alt: 'Grim', category: 'attacker_gadget' },
    { type: 'image', url: 'https://staticctf.ubisoft.com/J3yJr34U2pZ2Ieem48Dwy9uqj5PNUQTn/7qkMmMKIA8rGhDceraZSvl/36e0500d846245551923f9cf3ecce5c3/r6s-operator-ability-ram.png', alt: 'Ram', category: 'attacker_gadget' },
    { type: 'image', url: 'https://staticctf.ubisoft.com/J3yJr34U2pZ2Ieem48Dwy9uqj5PNUQTn/16gy72yx3AMn6pNE6HJm11/096d33d454536a2da6e5f26bae01d9ff/r6s-operator-ability-rauora.png', alt: 'Rauora', category: 'attacker_gadget' },
    // Defender Gadgets
    { type: 'image', url: './img/gadget/Rotation.webp', alt: 'Rotation', category: 'defender_gadget' },
    { type: 'image', url: './img/gadget/Reinforcement.webp', alt: 'Reinforcement', category: 'defender_gadget' },
    { type: 'image', url: './img/gadget/Barricade.webp', alt: 'Barricade', category: 'defender_gadget' },
    { type: 'image', url: './img/gadget/Barb.webp', alt: 'Barbed Wire', category: 'defender_gadget' },
    { type: 'image', url: 'https://staticctf.ubisoft.com/J3yJr34U2pZ2Ieem48Dwy9uqj5PNUQTn/gZuOXvuTu2i8hQX0B6auy/259f379a6283bae618443d722a896f1a/Bulletproof_camera.png', alt: 'Bulletproof Camera', category: 'defender_gadget' },
    { type: 'image', url: './img/gadget/Shield.webp', alt: 'Shield', category: 'defender_gadget' },
    { type: 'image', url: 'https://staticctf.ubisoft.com/J3yJr34U2pZ2Ieem48Dwy9uqj5PNUQTn/5toUEasFf4nw1vID6N8fpC/6d4abf9f8937dcfbf8b0837ec7940477/r6s-observationblocker-gadget.png', alt: 'Observation Blocker', category: 'defender_gadget' },
    { type: 'image', url: './img/gadget/ImpactGrenade.webp', alt: 'Impact Grenade', category: 'defender_gadget' },
    { type: 'image', url: './img/gadget/NitroCell.webp', alt: 'Nitro Cell', category: 'defender_gadget' },
    { type: 'image', url: './img/gadget/ProximityMine.webp', alt: 'Proximity Mine', category: 'defender_gadget' },
    { type: 'image', url: './img/gadget/ToxicBabe.webp', alt: 'Toxic Babe', category: 'defender_gadget' },
    { type: 'image', url: './img/gadget/Mute.webp', alt: 'Mute', category: 'defender_gadget' },
    { type: 'image', url: 'https://staticctf.ubisoft.com/J3yJr34U2pZ2Ieem48Dwy9uqj5PNUQTn/29N9nMqB8ZZxGCPz128ccD/439cb1fcb2f6d5385378cf073a5fbc30/Armor-Panel.png', alt: 'Armor Panel', category: 'defender_gadget' },
    { type: 'image', url: 'https://staticctf.ubisoft.com/J3yJr34U2pZ2Ieem48Dwy9uqj5PNUQTn/FLgwGbMiZTrWcK62KxPq8/d4e584420f85fa61c09e5e57e12d9dd9/Entry-Denial-Device.png', alt: 'Entry Denial Device', category: 'defender_gadget' },
    { type: 'image', url: 'https://staticctf.ubisoft.com/J3yJr34U2pZ2Ieem48Dwy9uqj5PNUQTn/37wX75QnY7XA6KbjM4aF5n/0ab116d398cf71463e11d43913818ec1/Shumikha-Launcher.png', alt: 'Shumikha Launcher', category: 'defender_gadget' },
    { type: 'image', url: './img/gadget/Jager.webp', alt: 'Jager', category: 'defender_gadget' },
    { type: 'image', url: './img/gadget/Bandit.webp', alt: 'Bandit', category: 'defender_gadget' },
    { type: 'image', url: './img/gadget/Frost.webp', alt: 'Frost', category: 'defender_gadget' },
    { type: 'image', url: './img/gadget/Valkyrie.webp', alt: 'Valkyrie', category: 'defender_gadget' },
    { type: 'image', url: './img/gadget/Echo.webp', alt: 'Echo', category: 'defender_gadget' },
    { type: 'image', url: 'https://staticctf.ubisoft.com/J3yJr34U2pZ2Ieem48Dwy9uqj5PNUQTn/1a1w8epOhWE8VtzvvCJG9d/b20cbb221f7d45e5838f839ce042f409/Black-mirror.png', alt: 'Black Mirror', category: 'defender_gadget' },
    { type: 'image', url: './img/gadget/Lesion.webp', alt: 'Lesion', category: 'defender_gadget' },
    { type: 'image', url: './img/gadget/Ela.webp', alt: 'Ela', category: 'defender_gadget' },
    { type: 'image', url: './img/gadget/Maestro.webp', alt: 'Maestro', category: 'defender_gadget' },
    { type: 'image', url: 'https://staticctf.ubisoft.com/J3yJr34U2pZ2Ieem48Dwy9uqj5PNUQTn/7sJYir66zAPq2omSvYeT2u/8fbe3370d32fb5433fb6d3a86d46a1b9/Prisma.png', alt: 'Prisma', category: 'defender_gadget' },
    { type: 'image', url: './img/gadget/Kaid.webp', alt: 'Kaid', category: 'defender_gadget' },
    { type: 'image', url: './img/gadget/Mozzie.webp', alt: 'Mozzie', category: 'defender_gadget' },
    { type: 'image', url: './img/gadget/Goyo.webp', alt: 'Goyo', category: 'defender_gadget' },
    { type: 'image', url: './img/gadget/Wamai.webp', alt: 'Wamai', category: 'defender_gadget' },
    { type: 'image', url: './img/gadget/MelusiBanshee.webp', alt: 'Melusi Banshee', category: 'defender_gadget' },
    { type: 'image', url: 'https://staticctf.ubisoft.com/J3yJr34U2pZ2Ieem48Dwy9uqj5PNUQTn/4hLJAAVKrf50wosG0471od/cde1867daf863c03754969f159ac00de/r6s-operator-ability-aruni.png', alt: 'Aruni', category: 'defender_gadget' },
    { type: 'image', url: './img/gadget/Thunderbird.webp', alt: 'Thunderbird', category: 'defender_gadget' },
    { type: 'image', url: './img/gadget/Thorn.webp', alt: 'Thorn', category: 'defender_gadget' },
    { type: 'image', url: './img/gadget/Azami.webp', alt: 'Azami', category: 'defender_gadget' },
    { type: 'image', url: './img/gadget/Fenrir.webp', alt: 'Fenrir', category: 'defender_gadget' },
    { type: 'image', url: './img/gadget/Tubarao.webp', alt: 'Tubarao', category: 'defender_gadget' },
    { type: 'image', url: 'https://staticctf.ubisoft.com/J3yJr34U2pZ2Ieem48Dwy9uqj5PNUQTn/56v8dxuabTfIHtPSmQX7AJ/9079454089effc91c685d7e759728797/r6s-operator-ability-skopos.png', alt: 'Skopos', category: 'defender_gadget' },
    { type: 'image', url: 'https://staticctf.ubisoft.com/J3yJr34U2pZ2Ieem48Dwy9uqj5PNUQTn/3vsaJrxndhmGGbRTzuEdaE/cbaa155ed784189c81b538bb787fe0f4/r6s-operator-ability-denari.png', alt: 'Denari', category: 'defender_gadget' },
    { type: 'image', url: './img/gadget/TacticalReinforcement.svg', alt: 'Tactical Reinforcement', category: 'defender_gadget', colorable: true, width: 78, height: 30 },
    { type: 'image', url: './img/gadget/AngledOpening.svg', alt: 'Angled Opening', category: 'defender_gadget', colorable: true, width: 48, height: 48 },
    { type: 'image', url: './img/gadget/VerticalArrow.svg', alt: 'Vertical Arrow', category: 'defender_gadget', colorable: true, width: 38, height: 54 },
    { type: 'image', url: './img/gadget/Scope.svg', alt: 'Scope', category: 'defender_gadget', colorable: true, width: 48, height: 48 },
    { type: 'image', url: './img/gadget/NoEntry.svg', alt: 'No Entry', category: 'defender_gadget', colorable: true, width: 48, height: 48 },
    { type: 'image', url: './img/gadget/DangerBurst.svg', alt: 'Danger Burst', category: 'defender_gadget', colorable: true, width: 48, height: 48 },
    { type: 'image', url: './img/gadget/Cross.svg', alt: 'Cross', category: 'defender_gadget', colorable: true, width: 48, height: 48 },
    { type: 'image', url: './img/gadget/HitMarker.svg', alt: 'Hit Marker', category: 'defender_gadget', colorable: true, width: 48, height: 48 },
    { type: 'image', url: './img/gadget/Footprint.svg', alt: 'Footprint', category: 'defender_gadget', colorable: true, width: 48, height: 48 }
];

function populateStickerTray() {
    // Clear existing stickers from all containers
    attackerStickersContainer.innerHTML = '';
    defenderStickersContainer.innerHTML = '';
    attackerGadgetsContainer.innerHTML = '';
    defenderGadgetsContainer.innerHTML = '';

    stickerTemplates.forEach(stickerData => {
        const stickerDiv = document.createElement('div');
        stickerDiv.classList.add('sticker-item', 'flex', 'items-center', 'justify-center', 'text-sm', 'font-bold', 'relative');
        stickerDiv.setAttribute('draggable', 'true');

        let currentDroppedSize = DEFAULT_SIZE;

        // Determine sizes based on category
        if (stickerData.category === 'attacker' || stickerData.category === 'defender') {
            currentDroppedSize = OPERATOR_DROPPED_SIZE;
        }

        // Set initial size
        stickerDiv.style.width = `${DEFAULT_SIZE}px`;
        stickerDiv.style.height = `${DEFAULT_SIZE}px`;
        stickerDiv.dataset.droppedSize = currentDroppedSize; // Store dropped size for later use
        stickerDiv.dataset.stickerType = 'image';
        if (stickerData.colorable) {
            setColorableStickerStyle(stickerDiv, stickerData.url);
            stickerDiv.style.width = `${stickerData.width}px`;
            stickerDiv.style.height = `${stickerData.height}px`;
            stickerDiv.dataset.label = stickerData.alt;
            stickerDiv.dataset.initialWidth = stickerData.width;
            stickerDiv.dataset.initialHeight = stickerData.height;
        } else {
            stickerDiv.style.backgroundImage = `url('${stickerData.url}')`;
        }
        stickerDiv.dataset.imageUrl = stickerData.url;
        stickerDiv.dataset.stickerSource = 'tray'; // Identify as original from tray
        stickerDiv.title = stickerData.alt;

        stickerDiv.addEventListener('dragstart', (e) => {
            draggedStickerOriginal = stickerDiv;
            e.dataTransfer.setData('text/plain', stickerDiv.dataset.stickerType); // Set data for drag
            e.dataTransfer.setDragImage(stickerDiv, DEFAULT_SIZE / 2, DEFAULT_SIZE / 2); // Center drag image
        });

        // Append to the correct category container
        switch (stickerData.category) {
            case 'attacker':
                attackerStickersContainer.appendChild(stickerDiv);
                break;
            case 'defender':
                defenderStickersContainer.appendChild(stickerDiv);
                break;
            case 'attacker_gadget':
                attackerGadgetsContainer.appendChild(stickerDiv);
                break;
            case 'defender_gadget':
                defenderGadgetsContainer.appendChild(stickerDiv);
                break;
            default:
                // Fallback for any stickers without a specified category
                attackerStickersContainer.appendChild(stickerDiv);
        }
    });
}
populateStickerTray(); // Initial population of stickers

// Allow stickers to be repositioned and deleted after being dropped
function makeStickerDraggable(stickerElement) {
    const rotateHandle = document.createElement('button');
    rotateHandle.type = 'button';
    rotateHandle.className = 'sticker-handle sticker-rotate-handle';
    rotateHandle.setAttribute('aria-label', 'Rotate icon');
    rotateHandle.title = 'Drag to rotate';
    stickerElement.appendChild(rotateHandle);

    let activePointerId = null;
    let interaction = null;
    let startX = 0;
    let startY = 0;
    let startLeft = 0;
    let startTop = 0;
    let startWidth = 0;
    let startHeight = 0;
    let startRotation = 0;
    let pointerStartAngle = 0;
    let moveStartPositions = [];

    stickerElement.addEventListener('pointerdown', (event) => {
        if (event.button === 2) {
            event.preventDefault();
            selectPlacedSticker(stickerElement);
            activePointerId = event.pointerId;
            stickerElement.setPointerCapture(activePointerId);
            startLeft = stickerElement.offsetLeft;
            startTop = stickerElement.offsetTop;
            startX = event.clientX;
            startY = event.clientY;
            startWidth = stickerElement.offsetWidth;
            startHeight = stickerElement.offsetHeight;
            startRotation = Number(stickerElement.dataset.rotation || 0);
            interaction = 'resize';
            return;
        }
        if (event.button !== 0) return;
        if (event.ctrlKey) {
            event.preventDefault();
            selectPlacedSticker(stickerElement, true);
            return;
        }
        selectPlacedSticker(stickerElement, false, selectedStickers.has(stickerElement));
        activePointerId = event.pointerId;
        stickerElement.setPointerCapture(activePointerId);
        startX = event.clientX;
        startY = event.clientY;
        startLeft = stickerElement.offsetLeft;
        startTop = stickerElement.offsetTop;
        startRotation = Number(stickerElement.dataset.rotation || 0);
        moveStartPositions = getSelectedMapItemPositions();

        if (event.target === rotateHandle) {
            interaction = 'rotate';
            const rect = stickerElement.getBoundingClientRect();
            pointerStartAngle = Math.atan2(
                event.clientY - (rect.top + rect.height / 2),
                event.clientX - (rect.left + rect.width / 2)
            );
        } else {
            interaction = 'move';
        }
    });

    stickerElement.addEventListener('pointermove', (event) => {
        if (event.pointerId !== activePointerId) return;

        if (interaction === 'move') {
            moveSelectedMapItems(moveStartPositions, event.clientX - startX, event.clientY - startY);
        } else if (interaction === 'resize') {
            stickerElement.style.width = `${Math.max(20, startWidth + event.clientX - startX)}px`;
            stickerElement.style.height = `${Math.max(20, startHeight + event.clientY - startY)}px`;
            if (stickerElement.dataset.colorable === 'true') {
                updateColorableStickerStroke(stickerElement, stickerElement.dataset.strokeColor, stickerElement.dataset.strokeWidth);
            }
            if (stickerElement === selectedSticker && stickerElement.dataset.colorable === 'true') {
                gadgetWidthInput.value = String(Math.round(stickerElement.offsetWidth));
                gadgetHeightInput.value = String(Math.round(stickerElement.offsetHeight));
            }
        } else if (interaction === 'rotate') {
            const rect = stickerElement.getBoundingClientRect();
            const pointerAngle = Math.atan2(
                event.clientY - (rect.top + rect.height / 2),
                event.clientX - (rect.left + rect.width / 2)
            );
            let angleDelta = pointerAngle - pointerStartAngle;
            if (angleDelta > Math.PI) angleDelta -= Math.PI * 2;
            if (angleDelta < -Math.PI) angleDelta += Math.PI * 2;
            const rotation = startRotation + angleDelta * 180 / Math.PI;
            stickerElement.dataset.rotation = rotation;
            stickerElement.style.transform = `rotate(${rotation}deg)`;
            if (stickerElement === selectedSticker && stickerElement.dataset.colorable === 'true') {
                gadgetRotationInput.value = String(Math.round(rotation));
            }
        }
    });

    function finishStickerInteraction(event) {
        if (event.pointerId !== activePointerId) return;
        if (interaction === 'move') {
            recordSelectedMapItemMoveUndo(moveStartPositions);
            moveStartPositions = [];
            activePointerId = null;
            interaction = null;
            return;
        }
        const changed = startLeft !== stickerElement.offsetLeft ||
            startTop !== stickerElement.offsetTop ||
            startWidth !== stickerElement.offsetWidth ||
            startHeight !== stickerElement.offsetHeight ||
            startRotation !== Number(stickerElement.dataset.rotation || 0);
        if (changed) {
            const previousState = {
                left: startLeft,
                top: startTop,
                width: startWidth,
                height: startHeight,
                rotation: startRotation
            };
            recordStickerUndo(() => {
                stickerElement.style.left = `${previousState.left}px`;
                stickerElement.style.top = `${previousState.top}px`;
                stickerElement.style.width = `${previousState.width}px`;
                stickerElement.style.height = `${previousState.height}px`;
                stickerElement.dataset.rotation = String(previousState.rotation);
                stickerElement.style.transform = `rotate(${previousState.rotation}deg)`;
                if (stickerElement.dataset.colorable === 'true') {
                    updateColorableStickerStroke(stickerElement, stickerElement.dataset.strokeColor, stickerElement.dataset.strokeWidth);
                    if (stickerElement === selectedSticker) updateGadgetEditor();
                }
            });
        }
        activePointerId = null;
        interaction = null;
        moveStartPositions = [];
    }

    stickerElement.addEventListener('pointerup', finishStickerInteraction);
    stickerElement.addEventListener('pointercancel', finishStickerInteraction);

    stickerElement.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        selectPlacedSticker(stickerElement);
    });

    // Double-click to delete a sticker
    stickerElement.addEventListener('dblclick', (e) => {
        e.stopPropagation();
        deleteSticker(stickerElement);
    });

    // For touch devices, handle double-tap
    let lastTap = 0;
    stickerElement.addEventListener('touchend', function(e) {
        const currentTime = new Date().getTime();
        const tapLength = currentTime - lastTap;
        if (tapLength < 300 && tapLength > 0) { // If two taps happen within 300ms
            e.preventDefault(); // Prevent accidental drag/zoom
            e.stopPropagation();
            deleteSticker(stickerElement);
        }
        lastTap = currentTime;
    });
}

/**
 * Deletes a given sticker element.
 * @param {HTMLElement} stickerElement - The sticker element to delete.
 */
function deleteSticker(stickerElement, shouldRecordUndo = true) {
    const index = droppedStickers.indexOf(stickerElement);
    if (index > -1) {
        droppedStickers.splice(index, 1); // Remove from array
        if (shouldRecordUndo && (
            (stickerElement.classList.contains('sticker-item') && !stickerElement.classList.contains('placed-image')) ||
            stickerElement.classList.contains('map-text')
        )) {
            const parent = stickerElement.parentNode;
            const nextSibling = stickerElement.nextSibling;
            recordStickerUndo(() => restoreSticker(stickerElement, parent, nextSibling, index));
        }
    }
    removePlacedElement(stickerElement);
    // showInfoMessage('Icon deleted!');
}

function addImageLayer(file, clientX, clientY) {
    if (!file.type.startsWith('image/')) {
        showInfoMessage('Please choose an image file.');
        return;
    }

    const objectUrl = URL.createObjectURL(file);
    const imageLayer = document.createElement('div');
    imageLayer.classList.add('dropped-sticker', 'placed-image');
    imageLayer.dataset.objectUrl = objectUrl;
    imageLayer.dataset.borderColor = stickerBorderColorInput.value;
    imageLayer.dataset.borderWidth = stickerBorderWidthInput.value;
    imageLayer.style.borderColor = stickerBorderColorInput.value;

    const image = document.createElement('img');
    image.alt = file.name;
    image.draggable = false;
    image.style.borderColor = stickerBorderColorInput.value;
    image.style.borderWidth = `${stickerBorderWidthInput.value}px`;
    imageLayer.appendChild(image);

    const resizeHandle = document.createElement('button');
    resizeHandle.type = 'button';
    resizeHandle.className = 'image-handle image-resize-handle';
    resizeHandle.setAttribute('aria-label', 'Resize image');
    resizeHandle.title = 'Drag to resize';
    imageLayer.appendChild(resizeHandle);

    const rotateHandle = document.createElement('button');
    rotateHandle.type = 'button';
    rotateHandle.className = 'image-handle image-rotate-handle';
    rotateHandle.setAttribute('aria-label', 'Rotate image');
    rotateHandle.title = 'Drag to rotate';
    imageLayer.appendChild(rotateHandle);

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'image-delete-button';
    deleteButton.textContent = '×';
    deleteButton.setAttribute('aria-label', 'Remove image');
    deleteButton.title = 'Remove image';
    imageLayer.appendChild(deleteButton);

    image.addEventListener('load', () => {
        const maxWidth = Math.min(220, canvasContainer.clientWidth * 0.4);
        const maxHeight = Math.min(180, canvasContainer.clientHeight * 0.4);
        const scale = Math.min(maxWidth / image.naturalWidth, maxHeight / image.naturalHeight, 1);
        const width = Math.max(40, image.naturalWidth * scale);
        const height = Math.max(40, image.naturalHeight * scale);
        imageLayer.style.width = `${width}px`;
        imageLayer.style.height = `${height}px`;
        const rect = canvasContainer.getBoundingClientRect();
        const x = clientX === undefined ? rect.width / 2 : clientX - rect.left;
        const y = clientY === undefined ? rect.height / 2 : clientY - rect.top;
        imageLayer.style.left = `${x - width / 2}px`;
        imageLayer.style.top = `${y - height / 2}px`;
    });
    image.addEventListener('error', () => {
        deleteSticker(imageLayer);
        showInfoMessage('Unable to load this image.');
    }, { once: true });

    imageLayer.addEventListener('dblclick', (event) => {
        event.preventDefault();
        event.stopPropagation();
        deleteSticker(imageLayer);
    });

    canvasContainer.appendChild(imageLayer);
    droppedStickers.push(imageLayer);
    selectPlacedImage(imageLayer);
    image.src = objectUrl;

    let activePointerId = null;
    let interaction = null;
    let startX = 0;
    let startY = 0;
    let startLeft = 0;
    let startTop = 0;
    let startWidth = 0;
    let startHeight = 0;
    let startRotation = 0;
    let lastPointerAngle = 0;

    function getRotation() {
        return Number(imageLayer.dataset.rotation || 0);
    }

    function getCenter() {
        const rect = imageLayer.getBoundingClientRect();
        return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    }

    imageLayer.addEventListener('pointerdown', (event) => {
        if (event.button !== 0) return;
        event.stopPropagation();
        selectPlacedImage(imageLayer);
        activePointerId = event.pointerId;
        imageLayer.setPointerCapture(activePointerId);
        startX = event.clientX;
        startY = event.clientY;
        startLeft = imageLayer.offsetLeft;
        startTop = imageLayer.offsetTop;
        startWidth = imageLayer.offsetWidth;
        startHeight = imageLayer.offsetHeight;
        startRotation = getRotation();

        if (event.target === resizeHandle) {
            interaction = 'resize';
        } else if (event.target === rotateHandle) {
            interaction = 'rotate';
            const center = getCenter();
            lastPointerAngle = Math.atan2(event.clientY - center.y, event.clientX - center.x);
        } else if (event.target === deleteButton) {
            interaction = 'delete';
        } else {
            interaction = 'move';
        }
    });

    imageLayer.addEventListener('pointermove', (event) => {
        if (event.pointerId !== activePointerId) return;
        if (interaction === 'move') {
            imageLayer.style.left = `${startLeft + event.clientX - startX}px`;
            imageLayer.style.top = `${startTop + event.clientY - startY}px`;
        } else if (interaction === 'resize') {
            const angle = startRotation * Math.PI / 180;
            const deltaX = event.clientX - startX;
            const deltaY = event.clientY - startY;
            const localX = deltaX * Math.cos(angle) + deltaY * Math.sin(angle);
            const localY = -deltaX * Math.sin(angle) + deltaY * Math.cos(angle);
            const scale = Math.max(40 / startWidth, 40 / startHeight,
                (startWidth + localX) / startWidth, (startHeight + localY) / startHeight);
            imageLayer.style.width = `${startWidth * scale}px`;
            imageLayer.style.height = `${startHeight * scale}px`;
        } else if (interaction === 'rotate') {
            const center = getCenter();
            const pointerAngle = Math.atan2(event.clientY - center.y, event.clientX - center.x);
            let angleDelta = pointerAngle - lastPointerAngle;
            if (angleDelta > Math.PI) angleDelta -= Math.PI * 2;
            if (angleDelta < -Math.PI) angleDelta += Math.PI * 2;
            startRotation += angleDelta * 180 / Math.PI;
            lastPointerAngle = pointerAngle;
            imageLayer.dataset.rotation = startRotation;
            imageLayer.style.transform = `rotate(${startRotation}deg)`;
        }
    });

    imageLayer.addEventListener('pointerup', (event) => {
        if (event.pointerId !== activePointerId) return;
        const wasDelete = interaction === 'delete';
        activePointerId = null;
        interaction = null;
        if (wasDelete) deleteSticker(imageLayer);
    });
    imageLayer.addEventListener('pointercancel', () => {
        activePointerId = null;
        interaction = null;
    });
}

canvasContainer.addEventListener('dragover', (e) => {
    e.preventDefault(); // Allow drop
    canvasContainer.classList.add('border-indigo-400', 'border-4'); // Visual feedback
});

canvasContainer.addEventListener('dragleave', () => {
    canvasContainer.classList.remove('border-indigo-400', 'border-4');
});

canvasContainer.addEventListener('drop', (e) => {
    e.preventDefault();
    canvasContainer.classList.remove('border-indigo-400', 'border-4');

    // Handle dropped stickers from tray
    if (draggedStickerOriginal && draggedStickerOriginal.dataset.stickerSource === 'tray') {
        const newSticker = document.createElement('div');
        newSticker.classList.add('sticker-item', 'dropped-sticker');

        // Set dropped size from the original sticker's dataset
        const droppedSize = parseInt(draggedStickerOriginal.dataset.droppedSize);
        newSticker.style.width = `${droppedSize}px`;
        newSticker.style.height = `${droppedSize}px`;
        if (draggedStickerOriginal.dataset.colorable === 'true') {
            newSticker.style.width = `${draggedStickerOriginal.dataset.initialWidth}px`;
            newSticker.style.height = `${draggedStickerOriginal.dataset.initialHeight}px`;
            setColorableStickerStyle(
                newSticker,
                draggedStickerOriginal.dataset.imageUrl,
                draggedStickerOriginal.dataset.fillColor,
                draggedStickerOriginal.dataset.strokeEnabled === 'true',
                draggedStickerOriginal.dataset.strokeColor,
                draggedStickerOriginal.dataset.strokeWidth
            );
            newSticker.dataset.label = draggedStickerOriginal.dataset.label;
        } else {
            newSticker.style.backgroundImage = draggedStickerOriginal.style.backgroundImage;
        }
        newSticker.dataset.stickerType = 'image';
        newSticker.dataset.imageUrl = draggedStickerOriginal.dataset.imageUrl;
        newSticker.dataset.borderColor = stickerBorderColorInput.value;
        newSticker.dataset.borderWidth = stickerBorderWidthInput.value;
        newSticker.style.borderColor = stickerBorderColorInput.value;
        newSticker.style.borderWidth = `${stickerBorderWidthInput.value}px`;

        // Position the sticker at the drop location relative to the container
        const containerRect = canvasContainer.getBoundingClientRect();

        // Use newSticker.offsetWidth/Height as they are now set
        newSticker.style.left = `${e.clientX - containerRect.left - newSticker.offsetWidth / 2}px`;
        newSticker.style.top = `${e.clientY - containerRect.top - newSticker.offsetHeight / 2}px`;

        canvasContainer.appendChild(newSticker);
        droppedStickers.push(newSticker); // Add to tracking array
        makeStickerDraggable(newSticker); // Make the new sticker draggable and deletable
        if (newSticker.dataset.colorable === 'true') selectPlacedSticker(newSticker);
        recordStickerUndo(() => {
            const index = droppedStickers.indexOf(newSticker);
            if (index !== -1) droppedStickers.splice(index, 1);
            removePlacedElement(newSticker);
        });
        // showInfoMessage('Sticker added!');
        draggedStickerOriginal = null; // Reset dragged sticker
    } else {
        const files = Array.from(e.dataTransfer.files).filter(file => file.type.startsWith('image/'));
        if (files.length > 0) {
            files.forEach(file => addImageLayer(file, e.clientX, e.clientY));
            showInfoMessage(files.length === 1 ? 'Image added to the board.' : 'Images added to the board.');
        } else {
            showInfoMessage('Please drop an image file.');
        }
    }
});

canvasContainer.addEventListener('click', (event) => {
    if (event.target === drawingCanvas || event.target === canvasContainer) {
        if (selectedImage) {
            selectedImage.classList.remove('selected-image');
            selectedImage = null;
        }
        clearSelectedStickers();
        if (!isTextToolActive) clearSelectedTextElements();
    }
});

// Update lastKnownMouseX and Y when mouse moves over the canvas container
canvasContainer.addEventListener('mousemove', (e) => {
    const rect = canvasContainer.getBoundingClientRect();
    lastKnownMouseX = e.clientX - rect.left;
    lastKnownMouseY = e.clientY - rect.top;
});

// Update lastKnownMouseX and Y when touch moves over the canvas container
canvasContainer.addEventListener('touchmove', (e) => {
    if (e.touches.length > 0) {
        const rect = canvasContainer.getBoundingClientRect();
        lastKnownMouseX = e.touches[0].clientX - rect.left;
        lastKnownMouseY = e.touches[0].clientY - rect.top;
    }
}, { passive: true }); // Passive true because we're just reading position, not preventing default behavior

document.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    const isTextEditor = event.target.isContentEditable && selectedText?.contains(event.target);
    if (event.ctrlKey && !event.shiftKey && !event.altKey && isTextEditor) {
        if (key === 'z') return;
        if (key === 'c') {
            const selection = window.getSelection();
            const hasSelectedText = selection && !selection.isCollapsed &&
                selectedText.contains(selection.anchorNode) &&
                selectedText.contains(selection.focusNode);
            if (hasSelectedText) {
                copiedMapItem = null;
                pasteCount = 0;
                return;
            }
            event.preventDefault();
            copyPlacedText(selectedText);
            pasteCount = 0;
            return;
        }
        if (key === 'v' && copiedMapItem?.type === 'text') {
            event.preventDefault();
            selectedText.contentEditable = 'false';
            selectedText.blur();
            pasteCopiedMapItem();
            return;
        }
    }

    const isTextInput = event.target instanceof HTMLInputElement &&
        !['button', 'checkbox', 'color', 'file', 'image', 'radio', 'range', 'reset', 'submit'].includes(event.target.type);
    if (event.target.isContentEditable ||
        event.target instanceof HTMLTextAreaElement ||
        event.target instanceof HTMLSelectElement ||
        isTextInput) {
        return;
    }

    if (!event.ctrlKey || event.shiftKey || event.altKey) return;

    if (key === 'z' && stickerUndoStack.length) {
        event.preventDefault();
        undoStickerAction();
    } else if (key === 'c' && selectedText?.isConnected) {
        event.preventDefault();
        copyPlacedText(selectedText);
        pasteCount = 0;
    } else if (key === 'c' && selectedSticker?.isConnected) {
        event.preventDefault();
        copiedMapItem = {
            type: 'sticker',
            element: selectedSticker.cloneNode(true)
        };
        pasteCount = 0;
    } else if (key === 'v' && copiedMapItem) {
        event.preventDefault();
        pasteCopiedMapItem();
    }
});

// --- Image Layer Upload ---

uploadImageBtn.addEventListener('click', () => imageUploadInput.click());

imageUploadInput.addEventListener('change', (e) => {
    const files = Array.from(e.target.files || []);
    files.forEach(file => addImageLayer(file));
    if (files.length > 0) {
        showInfoMessage(files.length === 1 ? 'Image added to the board.' : 'Images added to the board.');
    }
    imageUploadInput.value = '';
});

// --- Map and Floor Selection ---

const maps = {
    'placeholder': {
        name: '-- Select a Map --',
        floors: [{
            name: 'Placeholder',
            mapUrl: 'https://placehold.co/900x506/e0e0e0/555555?text=Load+Image+or+Drag+Here',
            blueprintUrl: 'https://placehold.co/900x506/e0e0e0/555555?text=Load+Image+or+Drag+Here'
        }],
        defaultFloorIndex: 0
    },
    'bank': {
        name: 'Bank',
        floors: [
            mapFloor('2F', 'bank_2f.webp', 'bank_2f_blueprint.png'),
            mapFloor('1F', 'bank_1f.webp', 'bank_1f_blueprint.png'),
            mapFloor('B1', 'bank_b1.webp', 'bank_b1_blueprint.png'),
        ],
        defaultFloorIndex: 0 // Start at 2F
    },
    'clubhouse': {
        name: 'Clubhouse',
        floors: [
            mapFloor('2F', 'club_2f.webp', 'clubhouse_2f_blueprint.png'),
            mapFloor('1F', 'club_1f.webp', 'clubhouse_1f_blueprint.png'),
            mapFloor('B1', 'club_b1.webp', 'clubhouse_b1_blueprint.png'),
        ],
        defaultFloorIndex: 0
    },
    'kafe': {
        name: 'Kafe Dostoyevsky',
        floors: [
            mapFloor('3F', 'kafe_3f.webp', 'Kafe Dostoyevsky_3f_blueprint.png'),
            mapFloor('2F', 'kafe_2f.webp', 'Kafe Dostoyevsky_2f_blueprint.png'),
            mapFloor('1F', 'kafe_1f.webp', 'Kafe Dostoyevsky_1f_blueprint.png'),
        ],
        defaultFloorIndex: 0
    },
    'chalet': {
        name: 'Chalet',
        floors: [
            mapFloor('2F', 'chalet_2f.webp', 'chalet_2f_blueprint.png'),
            mapFloor('1F', 'chalet_1f.webp', 'chalet_1f_blueprint.png'),
            mapFloor('B1', 'chalet_b1.webp', 'chalet_b1_blueprint.png'),
        ],
        defaultFloorIndex: 0
    },
    'border': {
        name: 'Border',
        floors: [
            mapFloor('2F', 'border_2f.webp', 'border_2f_blueprint.png'),
            mapFloor('1F', 'border_1f.webp', 'border_1f_blueprint.png'),
        ],
        defaultFloorIndex: 0
    },
    'nighthavenlabs': {
        name: 'Nighthaven Labs',
        floors: [
            mapFloor('2F', 'labs_2f.webp', 'Nighthaven Labs_2f_blueprint.png'),
            mapFloor('1F', 'labs_1f.webp', 'Nighthaven Labs_1f_blueprint.png'),
            mapFloor('B1', 'labs_b1.webp', 'Nighthaven Labs_b1_blueprint.png'),
        ],
        defaultFloorIndex: 0
    },
    'Villa': {
        name: 'Villa',
        floors: [
            mapFloor('2F', 'villa_2f.webp', 'villa_2f_blueprint.png'),
            mapFloor('1F', 'villa_1f.webp', 'villa_1f_blueprint.png'),
            mapFloor('B1', 'villa_basement.webp', 'villa_b1_blueprint.png'),
        ],
        defaultFloorIndex: 0
    },
    'lair': {
        name: 'Lair',
        floors: [
            mapFloor('2F', 'lair_2f.webp', 'lair_2f_blueprint.png'),
            mapFloor('1F', 'lair_1f.webp', 'lair_1f_blueprint.png'),
            mapFloor('B1', 'lair_b1.webp', 'lair_b1_blueprint.png'),
        ],
        defaultFloorIndex: 0
    },
    'fortress': {
        name: 'Fortress',
        floors: [
            mapFloor('2F', 'fortress_2f.webp', 'Fortress_2f_blueprint.png'),
            mapFloor('1F', 'fortress_1f.webp', 'Fortress_1f_blueprint.png'),
        ],
        defaultFloorIndex: 0
    },
};

function mapFloor(name, mapFilename, blueprintFilename = mapFilename) {
    return {
        name,
        mapUrl: `./img/map/${mapFilename}`,
        blueprintUrl: `./img/blueprint/${blueprintFilename}`
    };
}

/**
 * Populates a map dropdown with all available map names.
 */
function populateMapDropdown(select) {
    select.innerHTML = '';
    // Add a default "Select a map" option
    const defaultOption = document.createElement('option');
    defaultOption.value = 'placeholder';
    defaultOption.textContent = maps['placeholder'].name;
    select.appendChild(defaultOption);

    for (const id in maps) {
        if (id === 'placeholder') continue;
        const option = document.createElement('option');
        option.value = id;
        option.textContent = maps[id].name;
        select.appendChild(option);
    }
}

function populateTemplateDropdown() {
    populateMapDropdown(templateSelect);
    populateMapDropdown(blueprintSelect);

    templateSelect.value = 'placeholder';
    blueprintSelect.value = 'placeholder';
    loadMapAndFloor('placeholder', 0, 'map');
}

/**
 * Loads a specific map and floor, updates the image and floor controls.
 * @param {string} mapId - The ID of the map to load.
 * @param {number} floorIndex - The index of the floor to load within that map.
 */
function loadMapAndFloor(mapId, floorIndex, selector = currentMapSelector) {
    if (!maps[mapId]) {
        console.error(`Map ID "${mapId}" not found.`);
        return;
    }
    const map = maps[mapId];
    if (floorIndex < 0 || floorIndex >= map.floors.length) {
        console.error(`Floor index ${floorIndex} out of bounds for map "${mapId}".`);
        return;
    }

    const selectedFloorIndices = selector === 'blueprint' ? lastBlueprintFloorIndices : lastFloorIndices;
    selectedFloorIndices.set(mapId, floorIndex);
    if (hasLoadedMapFloor && currentMapId === mapId && currentFloorIndex === floorIndex && currentMapSelector === selector) {
        updateCurrentCanvasSelection();
        return;
    }

    saveCurrentMapFloor();
    currentMapSelector = selector;
    currentMapId = mapId;
    currentFloorIndex = floorIndex;

    const floor = map.floors[currentFloorIndex];
    templateImage.src = selector === 'blueprint' ? floor.blueprintUrl : floor.mapUrl;
    restoreCurrentMapFloor();
    hasLoadedMapFloor = true;
    updateFloorDisplay();
    updateFloorButtonsState();
    updateCurrentCanvasSelection();
}

/**
 * Updates the text display for the current floor.
 */
function updateFloorDisplay() {
    if (maps[currentMapId] && maps[currentMapId].floors[currentFloorIndex]) {
        currentFloorNameSpan.textContent = maps[currentMapId].floors[currentFloorIndex].name;
    } else {
        currentFloorNameSpan.textContent = '--';
    }
}

/**
 * Updates the enabled/disabled state of the floor switching buttons.
 */
function updateFloorButtonsState() {
    const map = maps[currentMapId];
    if (!map || map.floors.length <= 1) {
        prevFloorBtn.disabled = true;
        nextFloorBtn.disabled = true;
        floorControls.classList.add('hidden');
    } else {
        floorControls.classList.remove('hidden');
        prevFloorBtn.disabled = (currentFloorIndex === 0);
        nextFloorBtn.disabled = (currentFloorIndex === map.floors.length - 1);
    }
}

function updateCurrentCanvasSelection() {
    const selectorName = currentMapSelector === 'blueprint' ? 'Blueprint' : 'Map';
    const mapName = maps[currentMapId]?.name ?? '--';
    currentCanvasSelectionSpan.textContent = `${selectorName}: ${mapName}`;
}

function saveCurrentMapFloor() {
    if (!hasLoadedMapFloor) return;

    mapFloorStates.set(`${currentMapSelector}:${currentMapId}:${currentFloorIndex}`, {
        drawing: ctx.getImageData(0, 0, drawingCanvas.width, drawingCanvas.height),
        stickers: droppedStickers.slice()
    });

    if (selectedImage) selectedImage.classList.remove('selected-image');
    clearSelectedMapItems();
    selectedImage = null;

    droppedStickers.forEach(sticker => sticker.remove());
    droppedStickers = [];
    clearStickerUndoHistory();
}

function restoreCurrentMapFloor() {
    const state = mapFloorStates.get(`${currentMapSelector}:${currentMapId}:${currentFloorIndex}`);
    ctx.clearRect(0, 0, drawingCanvas.width, drawingCanvas.height);
    droppedStickers = state ? state.stickers.slice() : [];
    droppedStickers.forEach(sticker => canvasContainer.appendChild(sticker));

    if (!state) return;

    const { drawing } = state;
    if (drawing.width === drawingCanvas.width && drawing.height === drawingCanvas.height) {
        ctx.putImageData(drawing, 0, 0);
        return;
    }

    const savedCanvas = document.createElement('canvas');
    savedCanvas.width = drawing.width;
    savedCanvas.height = drawing.height;
    savedCanvas.getContext('2d').putImageData(drawing, 0, 0);
    ctx.drawImage(savedCanvas, 0, 0, drawingCanvas.width, drawingCanvas.height);
}

templateSelect.addEventListener('change', (event) => {
    const selectedMapId = event.target.value;
    const map = maps[selectedMapId];
    if (map) {
        loadMapAndFloor(selectedMapId, lastFloorIndices.get(selectedMapId) ?? map.defaultFloorIndex, 'map');
    }
});

blueprintSelect.addEventListener('change', (event) => {
    const selectedMapId = event.target.value;
    const map = maps[selectedMapId];
    if (map) {
        loadMapAndFloor(selectedMapId, lastBlueprintFloorIndices.get(selectedMapId) ?? map.defaultFloorIndex, 'blueprint');
    }
});

// Event listeners for floor switching buttons
prevFloorBtn.addEventListener('click', () => {
    if (currentFloorIndex > 0) {
        loadMapAndFloor(currentMapId, currentFloorIndex - 1, currentMapSelector);
    }
});

nextFloorBtn.addEventListener('click', () => {
    const map = maps[currentMapId];
    if (map && currentFloorIndex < map.floors.length - 1) {
        loadMapAndFloor(currentMapId, currentFloorIndex + 1, currentMapSelector);
    }
});

// Initialize the template dropdown and map display when the script loads
populateTemplateDropdown();
updateFloorDisplay();
updateFloorButtonsState();
