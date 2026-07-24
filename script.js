// PARAMETERS (State Variables)
let currentScene = 0;
let rawData = [];

// SCENES DEFINITION
const scenes = [
    {
        title: "Phase 1: The Initial Outbreak (2020)",
        desc: "In early 2020, COVID-19 spread rapidly. Testing was limited, but cumulative cases began a steady climb, exceeding 20 million by year-end.",
        endDate: new Date("2020-12-31"),
        annotations: [{
            note: { title: "Winter Surge Begins", label: "Cases spike as holidays approach." },
            data: { date: "2020-11-15", cases: 11000000 }
        }]
    },
    {
        title: "Phase 2: Vaccines & The Delta Wave (2021)",
        desc: "Despite the vaccine rollout in early 2021, the highly contagious Delta variant caused a massive resurgence in the latter half of the year.",
        endDate: new Date("2021-12-31"),
        annotations: [{
            note: { title: "Delta Peak", label: "A massive summer/fall wave." },
            data: { date: "2021-09-01", cases: 39000000 }
        }]
    },
    {
        title: "Phase 3: The Omicron Surge (2022+)",
        desc: "Late 2021 into 2022 saw the Omicron variant shatter previous records, resulting in the steepest curve of the entire pandemic.",
        endDate: new Date("2023-03-23"), // End of NYT dataset
        annotations: [{
            note: { title: "Omicron Explosion", label: "Unprecedented rate of infection." },
            data: { date: "2022-01-15", cases: 65000000 }
        }]
    }
];

// Setup SVG dimensions
const margin = {top: 50, right: 150, bottom: 50, left: 80},
      width = 800 - margin.left - margin.right,
      height = 500 - margin.top - margin.bottom;

const visContainer = d3.select("#vis-container");
const tooltip = visContainer.append("div")
  .attr("id", "tooltip")
  .attr("class", "tooltip");

const svg = visContainer.append("svg")
  .attr("width", width + margin.left + margin.right)
  .attr("height", height + margin.top + margin.bottom)
  .append("g")
    .attr("transform", `translate(${margin.left},${margin.top})`);

visContainer.on("click", function(event) {
    if (!event.target.closest(".annotation-marker") && !event.target.closest("#tooltip")) {
        hideTooltip();
    }
});

// Load Data
d3.csv("https://raw.githubusercontent.com/nytimes/covid-19-data/master/us.csv", function(d) {
    return {
        date: d3.timeParse("%Y-%m-%d")(d.date),
        cases: +d.cases,
        deaths: +d.deaths
    };
}).then(function(data) {
    rawData = data;
    updateScene(); // Initialize first scene
});

// TRIGGERS (Event Listeners)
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
    
    // Update Text
    d3.select("#scene-description").html(`<strong>${sceneData.title}</strong><br>${sceneData.desc}`);
    
    // Update Button States
    d3.select("#prev-btn").property("disabled", currentScene === 0);
    d3.select("#next-btn").property("disabled", currentScene === scenes.length - 1);

    hideTooltip();

    // Filter Data based on Scene Parameter
    const filteredData = rawData.filter(d => d.date <= sceneData.endDate);

    // Clear previous elements
    svg.selectAll("*").remove();

    // Scales
    const x = d3.scaleTime()
      .domain(d3.extent(filteredData, d => d.date))
      .range([ 0, width ]);
      
    // Fix Y axis domain to the max of the entire dataset so the scale doesn't jump
    const y = d3.scaleLinear()
      .domain([0, d3.max(rawData, d => d.cases)]) 
      .range([ height, 0 ]);

    // Axes
    svg.append("g")
      .attr("transform", `translate(0,${height})`)
      .call(d3.axisBottom(x));

    svg.append("g")
      .call(d3.axisLeft(y).tickFormat(d3.format(".2s"))); // Format as millions

    // Line
    svg.append("path")
      .datum(filteredData)
      .attr("class", "line")
      .attr("d", d3.line()
        .x(d => x(d.date))
        .y(d => y(d.cases))
      );

    // Axis Labels
    svg.append("text").attr("x", width/2).attr("y", height + 40).style("text-anchor", "middle").text("Date");
    svg.append("text").attr("transform", "rotate(-90)").attr("y", -60).attr("x", -height/2).style("text-anchor", "middle").text("Cumulative Cases");

    // ANNOTATIONS
    const annotationsLayer = svg.append("g").attr("class", "annotation-layer");

    annotationsLayer.selectAll(".annotation-marker")
      .data(sceneData.annotations)
      .enter()
      .append("g")
      .attr("class", "annotation-marker")
      .attr("transform", d => `translate(${x(new Date(d.data.date))}, ${y(d.data.cases)})`)
      .on("click", function(event, d) {
          event.stopPropagation();
          showTooltip(event, d);
      })
      .each(function() {
          d3.select(this)
            .append("circle")
            .attr("class", "marker-dot")
            .attr("r", 7);

          d3.select(this)
            .append("circle")
            .attr("class", "marker-hitbox")
            .attr("r", 14)
            .style("fill", "transparent");
      });
}

function showTooltip(event, annotation) {
    const container = visContainer.node();
    const [xPos, yPos] = d3.pointer(event, container);
    const tooltipWidth = 220;
    const tooltipHeight = 120;
    const left = Math.min(Math.max(xPos + 16, 12), container.clientWidth - tooltipWidth - 12);
    const top = Math.min(Math.max(yPos + 16, 12), container.clientHeight - tooltipHeight - 12);

    tooltip.html(`
        <button class="tooltip-close" type="button" aria-label="Close tooltip">×</button>
        <strong>${annotation.note.title}</strong>
        <p>${annotation.note.label}</p>
    `)
      .style("left", `${left}px`)
      .style("top", `${top}px`)
      .classed("visible", true);

    tooltip.select(".tooltip-close")
      .on("click", function(evt) {
          evt.stopPropagation();
          hideTooltip();
      });
}

function hideTooltip() {
    tooltip.classed("visible", false).html("");
}