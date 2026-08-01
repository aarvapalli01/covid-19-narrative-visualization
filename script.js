// PARAMETERS (State Variables)
let currentScene = 0;
let rawData = [];
let activeStartDate = null;
let activeEndDate = null;

// SCENES DEFINITION
const scenes = [
    {
        title: "Phase 1: The Initial Outbreak (2020)",
        desc: "In early 2020, COVID-19 spread rapidly across the nation. Testing was initially limited, but cumulative cases climbed steadily, surpassing 20 million by year-end.",
        startDate: new Date("2020-01-21"),
        endDate: new Date("2020-12-31"),
        annotations: [{
            note: { title: "Winter Surge Begins", label: "Cases spike sharply as holidays approach in late 2020." },
            data: { date: "2020-11-15", cases: 11000000 },
            dy: -50, dx: -50
        }]
    },
    {
        title: "Phase 2: Vaccines & The Delta Wave (2021)",
        desc: "Despite widespread vaccine rollouts in early 2021, the highly contagious Delta variant drove a significant surge throughout late summer and autumn.",
        startDate: new Date("2020-01-21"),
        endDate: new Date("2021-12-31"),
        annotations: [{
            note: { title: "Delta Peak", label: "Delta variant drives a major resurgence across the country." },
            data: { date: "2021-09-01", cases: 39000000 },
            dy: -40, dx: -70
        }]
    },
    {
        title: "Phase 3: The Omicron Surge (2022+)",
        desc: "Late 2021 into 2022 brought the Omicron variant, which shattered all previous infection records and produced the steepest slope of the pandemic.",
        startDate: new Date("2020-01-21"),
        endDate: new Date("2023-03-23"),
        annotations: [{
            note: { title: "Omicron Explosion", label: "Unprecedented transmission rates lead to near-vertical growth." },
            data: { date: "2022-01-15", cases: 65000000 },
            dy: 30, dx: -80
        }]
    }
];

// SVG Container Setup
const margin = {top: 40, right: 140, bottom: 50, left: 80},
      width = 850 - margin.left - margin.right,
      height = 480 - margin.top - margin.bottom;

const svg = d3.select("#vis-container")
  .append("svg")
    .attr("width", width + margin.left + margin.right)
    .attr("height", height + margin.top + margin.bottom)
  .append("g")
    .attr("transform", `translate(${margin.left},${margin.top})`);

const tooltip = d3.select("#tooltip");

// Load Data
d3.csv("https://raw.githubusercontent.com/nytimes/covid-19-data/master/us.csv", function(d) {
    return {
        date: d3.timeParse("%Y-%m-%d")(d.date),
        cases: +d.cases,
        deaths: +d.deaths
    };
}).then(function(data) {
    // Calculate daily new cases for granular hover details
    data.forEach((d, i) => {
        d.newCases = i === 0 ? d.cases : Math.max(0, d.cases - data[i - 1].cases);
    });
    
    rawData = data;
    initializeDatePickers();
    updateScene();
});

function formatDateForInput(date) {
    return date.toISOString().split("T")[0];
}

function initializeDatePickers() {
    const minDate = rawData[0].date;
    const maxDate = rawData[rawData.length - 1].date;

    const startInput = d3.select("#start-date");
    const endInput = d3.select("#end-date");

    startInput
        .attr("min", formatDateForInput(minDate))
        .attr("max", formatDateForInput(maxDate));
    
    endInput
        .attr("min", formatDateForInput(minDate))
        .attr("max", formatDateForInput(maxDate));

    // Event listeners for date range filtering
    startInput.on("change", handleCustomDateFilter);
    endInput.on("change", handleCustomDateFilter);
    d3.select("#reset-filter-btn").on("click", resetDateFilter);
}

function handleCustomDateFilter() {
    const startVal = d3.select("#start-date").node().value;
    const endVal = d3.select("#end-date").node().value;

    if (startVal) activeStartDate = new Date(startVal + "T00:00:00");
    if (endVal) activeEndDate = new Date(endVal + "T00:00:00");

    renderChart();
}

function resetDateFilter() {
    const scene = scenes[currentScene];
    activeStartDate = scene.startDate;
    activeEndDate = scene.endDate;

    d3.select("#start-date").property("value", formatDateForInput(activeStartDate));
    d3.select("#end-date").property("value", formatDateForInput(activeEndDate));

    renderChart();
}

// TRIGGERS (Scene Navigation Buttons)
d3.select("#next-btn").on("click", () => {
    if (currentScene < scenes.length - 1) {
        currentScene++;
        updateScene();
    }
});

d3.select("#prev-btn").on("click", () => {
    if (currentScene > 0) {
        currentScene--;
        updateScene();
    }
});

function updateScene() {
    const sceneData = scenes[currentScene];
    
    activeStartDate = sceneData.startDate;
    activeEndDate = sceneData.endDate;

    d3.select("#start-date").property("value", formatDateForInput(activeStartDate));
    d3.select("#end-date").property("value", formatDateForInput(activeEndDate));

    d3.select("#scene-description").html(`<strong>${sceneData.title}</strong><br>${sceneData.desc}`);
    
    d3.select("#prev-btn").property("disabled", currentScene === 0);
    d3.select("#next-btn").property("disabled", currentScene === scenes.length - 1);

    renderChart();
}

function renderChart() {
    // Filter Data based on Active Date Range Parameters
    const filteredData = rawData.filter(d => d.date >= activeStartDate && d.date <= activeEndDate);

    svg.selectAll("*").remove();

    if (filteredData.length === 0) {
        svg.append("text")
           .attr("x", width / 2)
           .attr("y", height / 2)
           .attr("text-anchor", "middle")
           .style("font-size", "15px")
           .style("fill", "#777")
           .text("No data available for the selected date range.");
        return;
    }

    // Scales
    const x = d3.scaleTime()
      .domain(d3.extent(filteredData, d => d.date))
      .range([0, width]);
      
    const y = d3.scaleLinear()
      .domain([0, d3.max(rawData, d => d.cases)]) 
      .range([height, 0]);

    // Axes
    svg.append("g")
      .attr("transform", `translate(0,${height})`)
      .call(d3.axisBottom(x).ticks(6));

    svg.append("g")
      .call(d3.axisLeft(y).tickFormat(d3.format(".2s")));

    // Primary Line Path
    svg.append("path")
      .datum(filteredData)
      .attr("class", "line")
      .attr("d", d3.line()
        .x(d => x(d.date))
        .y(d => y(d.cases))
      );

    // Axis Labels
    svg.append("text")
      .attr("class", "axis-label")
      .attr("x", width / 2)
      .attr("y", height + 40)
      .style("text-anchor", "middle")
      .text("Date");

    svg.append("text")
      .attr("class", "axis-label")
      .attr("transform", "rotate(-90)")
      .attr("y", -60)
      .attr("x", -height / 2)
      .style("text-anchor", "middle")
      .text("Cumulative COVID-19 Cases");

    // ANNOTATIONS
    const sceneData = scenes[currentScene];
    const activeAnnotations = sceneData.annotations.filter(a => {
        const aDate = new Date(a.data.date);
        return aDate >= activeStartDate && aDate <= activeEndDate;
    });

    if (activeAnnotations.length > 0) {
        const type = d3.annotationCalloutElbow;
        const annotations = activeAnnotations.map(a => ({
            note: { title: a.note.title, label: a.note.label, wrap: 160 },
            x: x(new Date(a.data.date)),
            y: y(a.data.cases),
            dy: a.dy, 
            dx: a.dx,
            type: type,
            color: ["#2c3e50"]
        }));

        const makeAnnotations = d3.annotation().annotations(annotations);
        svg.append("g").attr("class", "annotation-group").call(makeAnnotations);
    }

    // --- FREE-FORM INTERACTIVE HOVER / TOOLTIP IMPLEMENTATION ---
    const focusGroup = svg.append("g").style("display", "none");

    const focusLine = focusGroup.append("line")
        .attr("class", "focus-line")
        .attr("y1", 0)
        .attr("y2", height);

    const focusCircle = focusGroup.append("circle")
        .attr("class", "focus-circle")
        .attr("r", 6);

    const bisectDate = d3.bisector(d => d.date).left;

    // Interactive Overlay capturing mouse movement over chart area
    svg.append("rect")
        .attr("class", "overlay")
        .attr("width", width)
        .attr("height", height)
        .on("mouseover", () => {
            focusGroup.style("display", null);
            tooltip.style("opacity", 1);
        })
        .on("mouseout", () => {
            focusGroup.style("display", "none");
            tooltip.style("opacity", 0);
        })
        .on("mousemove", function(event) {
            const mouseX = d3.pointer(event)[0];
            const x0 = x.invert(mouseX);
            const i = bisectDate(filteredData, x0, 1);
            
            let d;
            if (i >= filteredData.length && i > 0) {
                d = filteredData[filteredData.length - 1];
            } else if (i === 0) {
                d = filteredData[0];
            } else {
                const d0 = filteredData[i - 1];
                const d1 = filteredData[i];
                d = x0 - d0.date > d1.date - x0 ? d1 : d0;
            }

            if (!d) return;

            const xPos = x(d.date);
            const yPos = y(d.cases);

            focusCircle.attr("cx", xPos).attr("cy", yPos);
            focusLine.attr("x1", xPos).attr("x2", xPos);

            const dateStr = d.date.toLocaleDateString("en-US", {
                month: "short", day: "numeric", year: "numeric"
            });

            tooltip.html(`
                <strong>📅 ${dateStr}</strong><br/>
                • <strong>Total Cases:</strong> ${d.cases.toLocaleString()}<br/>
                • <strong>Daily New Cases:</strong> ${d.newCases.toLocaleString()}<br/>
                • <strong>Total Deaths:</strong> ${d.deaths.toLocaleString()}
            `);

            const tooltipWidth = 190;
            let tooltipX = xPos + margin.left + 15;
            if (tooltipX + tooltipWidth > width + margin.left) {
                tooltipX = xPos + margin.left - tooltipWidth - 15;
            }

            tooltip
                .style("left", `${tooltipX}px`)
                .style("top", `${yPos + margin.top - 20}px`);
        });
}