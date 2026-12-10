// INPUT PAGE

const typeOfGame = document.getElementById("type-of-game");
const numberOfPoints = document.getElementById("number-of-points");
const typeOfCourts = document.getElementById("type-of-court");
const numberOfCourts = document.getElementById("number-of-courts");


const playerNames = [];

function gameInfo() {
    const selectedTypeOfGame = typeOfGame.querySelector('input[name="game"]:checked').value;
    const selectedNumberOfPoints = numberOfPoints.querySelector('input[name="points"]:checked').value;
    const selectedTypeOfCourts = typeOfCourts.querySelector('input[name="court-type"]:checked').value;
    const selectedNumberOfCourts = numberOfCourts.querySelector('input[name="courts"]:checked').value;

    return {
        format: selectedTypeOfGame,
        points: selectedNumberOfPoints,
        type: selectedTypeOfCourts,
        courts: selectedNumberOfCourts
    };
}

function addPlayers() {
    // get the input element and its value
    const newPlayer = document.getElementById("newPlayer");
    const newName = newPlayer.value.trim();

    // check if the input is not empty
    if (newName !== "") {
        // Make sure the name saves with uppercase
        const formattedName = newName.charAt(0).toUpperCase() + newName.slice(1);

        // Do not allow duplicate names (case-insensitive)
        const isDuplicate = playerNames.some(name => name.toLowerCase() === formattedName.toLowerCase());
        if (isDuplicate) {
            showError("This name is already added. Please use a different name.");
            return;
        }
        clearError();

        // Adds the name with uppercase to the playerNames array
        playerNames.push(formattedName.toString());

        // clear the input field and keep it ready for the next name
        newPlayer.value = "";
        updatePlayerList();
        newPlayer.focus();
    } 

}

function handleEnterKey(event) {
    // Enter adds the player; preventDefault keeps the keyboard open on mobile
    if (event.key === "Enter" || event.keyCode === 13) {
        event.preventDefault(); // Also stops the form submit, so the player is added once
        addPlayers();
    }
}

// Add event listener to detect "Enter" key on the input
document.getElementById("newPlayer").addEventListener("keydown", handleEnterKey);

// Fallback: if the keyboard's Enter submits the form instead, add the player from there
document.getElementById("addPlayerForm").addEventListener("submit", event => {
    event.preventDefault();
    addPlayers();
});

// Tapping Add must not take focus from the name field, so the keyboard stays open
document.getElementById("addButton").addEventListener("pointerdown", event => event.preventDefault());
document.getElementById("addButton").addEventListener("mousedown", event => event.preventDefault());

function updatePlayerList() {
    // Show the players, each with a remove button
    const playerList = document.getElementById("playerList");
    playerList.replaceChildren();

    playerNames.forEach((name, index) => {
        const listItem = document.createElement("li");

        const nameText = document.createElement("span");
        nameText.className = "player-name";
        nameText.textContent = name;

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "remove-player";
        deleteButton.textContent = "\u00d7";
        deleteButton.setAttribute("aria-label", "Remove " + name);
        deleteButton.onclick = function() {
            deletePlayer(index);
        };

        listItem.append(nameText, deleteButton);
        playerList.appendChild(listItem);
    });

    document.getElementById("clearPlayersButton").style.display = playerNames.length > 0 ? "inline-block" : "none";
    updatePlayerCount();
}

function updatePlayerCount() {
    // "5 players (4-7)": number of players and the allowed range for the chosen setup
    const limits = Schedule.playerLimits(gameInfo());
    const count = document.getElementById("number-of-players");
    const n = playerNames.length;
    count.textContent = n + (n === 1 ? " player" : " players") + " (" + limits.min + "\u2013" + limits.max + ")";
    // Red only when there are too many; too few is normal while players are being added
    count.classList.toggle("out-of-range", n > limits.max);
}

function deletePlayer(index) {
    // Remove the player from the array based on index
    playerNames.splice(index, 1);

    // Update the displayed player list
    updatePlayerList();
}

function clearPlayers() {
    // Start blank: no players, default setup, and forget the last used setup
    if (!confirm("Clear the player list and start blank?")) return;
    playerNames.length = 0;
    clearLastSetup();
    applySetup(DEFAULT_SETUP);
    clearError();
    updatePlayerList();
}

const DEFAULT_SETUP = { format: 'americano', points: '21', type: 'double', courts: '1' };

function applySetup(setup) {
    // Select the radio buttons for a stored setup
    const select = (name, value) => {
        const input = document.querySelector('input[name="' + name + '"][value="' + value + '"]');
        if (input) input.checked = true;
    };
    select('game', setup.format);
    select('points', setup.points);
    select('court-type', setup.type);
    select('courts', setup.courts);
}

function loadLastPlayers() {
    // Start from the setup and players of the last tournament, if any
    const last = loadLastSetup();
    if (!last) return;
    if (last.setup) applySetup(last.setup);
    if (Array.isArray(last.players)) {
        last.players.forEach(p => { if (typeof p === 'string') playerNames.push(p); });
    }
}

// The allowed number of players depends on single/double and courts
["court-type", "courts"].forEach(name => {
    document.querySelectorAll('input[name="' + name + '"]').forEach(input =>
        input.addEventListener("change", updatePlayerCount));
});

function startGame() {
    const setup = gameInfo();
    const players = playerNames.slice();

    // Allowed number of players comes from the rotation schedule
    const limits = Schedule.playerLimits(setup);
    const courtText = setup.courts == 1 ? "one court" : "two courts";
    if (players.length < limits.min || players.length > limits.max) {
        var error = "A " + setup.type + " game with " + courtText + "<br>needs " +
                    limits.min + " to " + limits.max + " players.";
        showError(error); // Display error message

    } else {
        // This will go if no error messages
        clearError();
        saveLastSetup(setup, players);
        saveState(createState(setup, players));
        window.location.href = "game.html";
    }

    //gameInfo();
}

function showError(message) {
    let errorMessageElement = document.getElementById("errorMessage");
    errorMessageElement.innerHTML = message;
    errorMessageElement.style.display = "block"; // Display the error message
}

function clearError() {
    let errorMessageElement = document.getElementById("errorMessage");
    errorMessageElement.innerHTML = "";
    errorMessageElement.style.display = "none"; // Hide the error message
}

// Resume or start new when a tournament is already stored
function showResumeChoice() {
    const state = loadState();
    const resume = document.getElementById("resumeContainer");
    const setupForm = document.getElementById("setupContainer");
    if (state) {
        const matchNo = (state.current || 0) + 1;
        document.getElementById("resumeInfo").textContent =
            "You have a tournament in progress (match " + matchNo + ", " +
            state.players.length + " players). Your results are saved.";
        resume.style.display = "block";
        setupForm.style.display = "none";
    } else {
        resume.style.display = "none";
        setupForm.style.display = "block";
    }
}

function resumeTournament() {
    window.location.href = "game.html";
}

function startNewTournament() {
    if (!confirm("Start a new tournament? The current tournament will be deleted.")) return;
    clearState();
    showResumeChoice();
}

// Footer year
document.querySelectorAll(".current-year").forEach(el => { el.textContent = new Date().getFullYear(); });

loadLastPlayers();
updatePlayerList();
showResumeChoice();
