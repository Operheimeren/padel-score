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

        // clear the input field
        newPlayer.value = "";
        updatePlayerList();
    } 

}

function handleEnterKey(event) {
    // Checks if the Enter or "Go" key has been pressed
    if (event.key === "Enter" || event.key === "Go") {
        addPlayers();
        event.preventDefault(); // Prevent default behavior like form submission
    }
}

// Add event listener to detect "Enter" key on the input
document.getElementById("newPlayer").addEventListener("keydown", handleEnterKey);

function updatePlayerList() {
    // get the list element
    const playerList = document.getElementById("playerList");

    // clear existing list items
    playerList.innerHTML = "";

    // add each name to the list
    playerNames.forEach((name, index) => {
        const listItem = document.createElement("li");

        // Set up flex styling on list items
        listItem.style.display = "flex";
        listItem.style.justifyContent = "space-between";
        listItem.style.alignItems = "center";
        listItem.style.width = "150px"; // Set a fixed width to ensure alignment

        // Create the text node with player name 
        const nameText = document.createTextNode(name);
        listItem.appendChild(nameText);

        // Create a delete button for each player
        const deleteButton = document.createElement("button");
        deleteButton.textContent = "X";
        //deleteButton.style.marginLeft = "10px"

        // Add click event listener to delete players
        deleteButton.onclick = function() {
            deletePlayer(index);
        };

        // Append the delete button to the list item 
        listItem.appendChild(deleteButton);

        // Append the list item to the player list 
        playerList.appendChild(listItem);

    });
}

function deletePlayer(index) {
    // Remove the player from the array based on index
    playerNames.splice(index, 1);

    // Update the displayed player list
    updatePlayerList();
}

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

showResumeChoice();
