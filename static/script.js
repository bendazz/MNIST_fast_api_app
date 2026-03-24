// --- Network SVG drawing ---
const layerSizes = [6, 5, 4, 4]; // visual node counts per layer
const layerLabels = ["784", "128", "64", "10"];
const svgNS = "http://www.w3.org/2000/svg";
const svg = document.getElementById("network-svg");
const xPositions = [30, 100, 170, 220];
const nodeRadius = 8;

// Compute y positions for each layer's nodes (centered vertically in 260px)
function yPositions(count) {
    const spacing = 36;
    const totalHeight = (count - 1) * spacing;
    const startY = (260 - totalHeight) / 2;
    return Array.from({ length: count }, (_, i) => startY + i * spacing);
}

const layers = layerSizes.map((count, i) => {
    const ys = yPositions(count);
    const x = xPositions[i];
    return ys.map(y => ({ x, y }));
});

// Draw connections first (so they're behind nodes)
const allLines = [];
for (let l = 0; l < layers.length - 1; l++) {
    for (const a of layers[l]) {
        for (const b of layers[l + 1]) {
            const line = document.createElementNS(svgNS, "line");
            line.setAttribute("x1", a.x);
            line.setAttribute("y1", a.y);
            line.setAttribute("x2", b.x);
            line.setAttribute("y2", b.y);
            svg.appendChild(line);
            allLines.push({ el: line, layer: l });
        }
    }
}

// Draw nodes
const allNodes = [];
for (let l = 0; l < layers.length; l++) {
    for (const pos of layers[l]) {
        const circle = document.createElementNS(svgNS, "circle");
        circle.setAttribute("cx", pos.x);
        circle.setAttribute("cy", pos.y);
        circle.setAttribute("r", nodeRadius);
        svg.appendChild(circle);
        allNodes.push({ el: circle, layer: l });
    }
}

// --- Animation: light up layer by layer ---
function animateNetwork() {
    return new Promise(resolve => {
        const totalLayers = layers.length;
        let step = 0;

        function lightLayer() {
            // Light nodes
            allNodes
                .filter(n => n.layer === step)
                .forEach(n => n.el.classList.add("active"));
            // Light lines going INTO this layer
            allLines
                .filter(l => l.layer === step - 1)
                .forEach(l => l.el.classList.add("active"));

            step++;
            if (step < totalLayers) {
                setTimeout(lightLayer, 300);
            } else {
                setTimeout(resolve, 300);
            }
        }

        lightLayer();
    });
}

function resetNetwork() {
    allNodes.forEach(n => n.el.classList.remove("active"));
    allLines.forEach(l => l.el.classList.remove("active"));
}

// --- App state ---
let currentIndex = null;
let currentLabel = null;

const fetchBtn = document.getElementById("fetch-btn");
const predictBtn = document.getElementById("predict-btn");
const pipeline = document.getElementById("pipeline");
const digitImg = document.getElementById("digit-img");
const labelText = document.getElementById("label-text");
const predictionText = document.getElementById("prediction-text");
const emoji = document.getElementById("emoji");

// Fetch random image
fetchBtn.addEventListener("click", async () => {
    // Reset output side
    predictionText.textContent = "?";
    emoji.textContent = "";
    resetNetwork();

    const res = await fetch("/random-image");
    const data = await res.json();

    currentIndex = data.index;
    currentLabel = data.label;

    digitImg.src = "data:image/png;base64," + data.image;
    labelText.textContent = data.label;
    pipeline.hidden = false;
    predictBtn.disabled = false;
});

// Send through network
predictBtn.addEventListener("click", async () => {
    predictBtn.disabled = true;
    predictionText.textContent = "?";
    emoji.textContent = "";
    resetNetwork();

    // Animate the network lighting up
    await animateNetwork();

    // Call predict endpoint
    const res = await fetch("/predict?index=" + currentIndex);
    const data = await res.json();

    predictionText.textContent = data.prediction;

    if (data.prediction === currentLabel) {
        emoji.textContent = "\u{1F603}"; // smiley
    } else {
        emoji.textContent = "\u{1F61E}"; // frowney
    }
});
