"use strict";

const colors = ["#817fa1", "#ad8159", "#5c85a7", "#8b78ac", "#3d8b89", "#638d6e"];
const opinion = ["Strongly disagree", "Disagree", "Agree", "Strongly agree"];
const seminar = ["Disagree", "Neither agree nor disagree", "Agree"];
const displayedQuestions = [
    [3, "This seminar helped me to feel socially connected", seminar],
    [4, "This seminar taught me new ways to cope with my grief", seminar],
    [5, "This seminar helped me to better understand my grief", seminar],
    [6, "This seminar has given me hope for the future", seminar],
    [9, "I have a positive outlook toward life", opinion],
    [10, "I have short and/or long range goals", opinion],
    [11, "I feel all alone", opinion],
    [12, "I can see possibilities in the midst of difficulties", opinion],
    [13, "I have faith that gives me comfort", opinion],
    [14, "I feel scared about my future", opinion],
    [15, "I can recall happy/joyful times", opinion],
    [16, "I have deep inner strength", opinion],
    [17, "I am able to give and receive care/love", opinion],
    [18, "I have a sense of direction", opinion],
    [19, "I believe that each day has potential", opinion],
    [20, "I feel my life has value and worth", opinion]
];

function make(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
}
function field(label, value, valueClass = "") {
    const node = make("div");
    node.append(make("span", label, "field-label"), make("strong", value, valueClass));
    return node;
}
function dateText(date) {
    return new Date(date + "T00:00:00Z").toLocaleDateString("en-US", {
        month:"short", day:"numeric", year:"numeric", timeZone:"UTC"
    });
}
function scoreText(score) {
    if (!Number.isFinite(score)) return "Not available";
    return score * 100 >= 99.995 ? ">99.99%" : (score * 100).toFixed(2) + "%";
}
async function loadSurvivorDashboard() {
    const dashboard = document.getElementById("survivor-dashboard");
    const select = document.getElementById("survivor-select");
    const results = document.getElementById("dashboard-results");
    const profile = document.getElementById("survivor-profile");
    const timeline = document.getElementById("journey-timeline");
    const details = document.getElementById("survey-details");
    const feedback = document.getElementById("survey-feedback");
    const responses = document.getElementById("survey-responses");
    const error = document.getElementById("dashboard-error");

    try {
        const response = await fetch("./data/survivor_results.json");
        if (!response.ok) throw new Error("Unable to load survivor data");
        const data = await response.json();
        if (!Array.isArray(data.survivors) || !data.survivors.length ||
            data.survivors.some(p => !Array.isArray(p.surveys) || !p.surveys.length)) {
            throw new Error("Invalid survivor history");
        }
        select.replaceChildren();
        data.survivors.forEach(p => {
            select.add(new Option(p.name + " · " + p.survivor_id, p.survivor_id));
        });

        function renderSurvey(survey) {
            document.getElementById("selected-heading").textContent =
                "Selected survey · Q" + survey.quarter + " · " + dateText(survey.survey_date);
            details.replaceChildren(
                field("Predicted category", survey.category, "prediction-category"),
                field("Model prediction score", scoreText(survey.prediction_score), "prediction-score")
            );
            const note = make("span", "Uncalibrated probability", "field-label");
            details.lastChild.append(note);
            feedback.replaceChildren(make("strong", "Survivor feedback"),
                make("p", survey.q21 ? "“" + survey.q21 + "”" : "Not provided"),
                make("span", "Fictional response; not used by the classifier.", "field-label"));
            responses.replaceChildren();
            displayedQuestions.forEach(([number, question, scale]) => {
                const row = make("div", undefined, "response-row");
                const value = survey["q" + number];
                row.append(make("strong", question), make("span", scale[value] ?? "Not provided"));
                responses.append(row);
            });
            timeline.querySelectorAll("button").forEach(button => {
                const selected = button.dataset.id === String(survey.Id);
                button.classList.toggle("selected", selected);
                button.setAttribute("aria-pressed", String(selected));
            });
        }

        function renderSurvivor() {
            const survivor = data.survivors.find(p => p.survivor_id === select.value);
            if (!survivor) return;
            const surveys = [...survivor.surveys].sort((a,b) => a.quarter - b.quarter);
            profile.replaceChildren(
                field(survivor.survivor_id, survivor.name, "profile-name"),
                field("Age group", survivor.age_group),
                field("Gender", survivor.gender),
                field("Relationship to deceased", survivor.relationship)
            );
            timeline.replaceChildren();
            surveys.forEach(survey => {
                const button = make("button", undefined, "quarter-card");
                button.type = "button";
                button.dataset.id = String(survey.Id);
                button.style.setProperty("--category", colors[survey.label - 1] || "#748493");
                button.append(make("strong", "Q" + survey.quarter),
                    make("small", dateText(survey.survey_date)),
                    make("span", survey.category, "category-text"));
                button.addEventListener("click", () => renderSurvey(survey));
                timeline.append(button);
            });
            renderSurvey(surveys[surveys.length-1]);
        }
        select.addEventListener("change", renderSurvivor);
        renderSurvivor();
        select.disabled = false;
        results.hidden = false;
    } catch (err) {
        select.replaceChildren(new Option("Unavailable", ""));
        error.textContent = "The survivor data could not be loaded. Verify that data/survivor_results.json exists and serve the site with a local web server or GitHub Pages.";
        error.hidden = false;
        console.error(err);
    } finally {
        dashboard.setAttribute("aria-busy", "false");
    }
}
document.addEventListener("DOMContentLoaded", loadSurvivorDashboard);

