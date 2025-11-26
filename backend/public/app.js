// ----------------------------------------------------------
// Log to the browser console that this script has been loaded.
// ----------------------------------------------------------
console.log("app.js loaded");

// ----------------------------------------------------------
// Global state variables used across this file.
// `let` declares a variable whose value can change.
//
// currentSortKey:
//   - null  → no sorting active
//   - "name", "weight", etc. → which column we're sorting by
//
// currentSortDirection:
//   -  1 → ascending order
//   - -1 → descending order
//
// currentEditName:
//   - null → no unicorn currently being edited
//   - "Roooooodles" → we are editing that unicorn (by name)
// ----------------------------------------------------------
let currentSortKey = null;
let currentSortDirection = 1;
let currentEditName = null;

// ----------------------------------------------------------
// Wait until the initial HTML document has been completely
// loaded and parsed before running this code.
//
// `document.addEventListener("DOMContentLoaded", callback)`
// registers a function (`callback`) to run once, when the
// DOM is ready. This ensures calls like `getElementById`
// can actually find elements in the page.
// ----------------------------------------------------------
document.addEventListener("DOMContentLoaded", () => {
    // Grab references to key DOM elements by their IDs.

    const loadAllButton = document.getElementById("loadAllButton");
    const filterForm = document.getElementById("filterForm");
    const clearFiltersButton = document.getElementById("clearFiltersButton");
    const createUnicornForm = document.getElementById("createUnicornForm");
    const editUnicornForm = document.getElementById("editUnicornForm");
    const editCancelButton = document.getElementById("editCancelButton");

    // Column toggle checkboxes for showing/hiding columns.
    const toggleName = document.getElementById("toggleName");
    const toggleWeight = document.getElementById("toggleWeight");
    const toggleLoves = document.getElementById("toggleLoves");
    const toggleVampires = document.getElementById("toggleVampires");
    const toggleGender = document.getElementById("toggleGender");
    const toggleVaccinated = document.getElementById("toggleVaccinated");

    // ------------------------------------------------------
    // When the filter form is submitted
    //  prevent the default form submission,
    // construct a query string from the filter inputs, and
    // load unicorns with that query.
    //
    // `event.preventDefault()` stops the browser from doing
    // default submit behaviour (which would reload the page).
    // ------------------------------------------------------
    filterForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const queryString = buildQueryFromFilters();
        loadAllUnicorns(queryString);
    });

    // ------------------------------------------------------
    // When "Clear" is clicked:
    //   - reset the filter form to its default values
    //   - reload all unicorns (no filters)
    //
    // `filterForm.reset()` sets all inputs back to defaults.
    // ------------------------------------------------------
    clearFiltersButton.addEventListener("click", () => {
        filterForm.reset();
        loadAllUnicorns("");
    });

    // ------------------------------------------------------
    // When the "Edit unicorn" form is submitted:
    //   - prevent default page reload
    //   - run update handler to send a PUT request
    // ------------------------------------------------------
    editUnicornForm.addEventListener("submit", (event) => {
        event.preventDefault();
        handleUpdateUnicorn();
    });

    // ------------------------------------------------------
    // When "Cancel" is clicked in the edit form:
    //   - clear the form
    //   - hide it
    // ------------------------------------------------------
    editCancelButton.addEventListener("click", () => {
        clearEditForm();
    });

    // ------------------------------------------------------
    // Sorting: attach a click handler to each table header
    // with class="sortable".
    //
    // `document.querySelectorAll("th.sortable")` returns a
    // NodeList of all <th> elements with that class.
    //
    // `forEach((th) => { ... })` loops through each header.
    // ------------------------------------------------------
    document.querySelectorAll("th.sortable").forEach((th) => {
        th.addEventListener("click", () => {
            // Each <th> has a data-sort-key attribute like
            // data-sort-key="name". We read that via .dataset.
            const sortKey = th.dataset.sortKey;

            // If the user clicks the same column again,
            // cycle the sort direction:
            //   asc (1) → desc (-1) → off (null).
            if (currentSortKey === sortKey) {
                if (currentSortDirection === 1) {
                    currentSortDirection = -1;  // now descending
                } else if (currentSortDirection === -1) {
                    currentSortKey = null;      // turn sorting off
                } else {
                    currentSortDirection = 1;   // back to ascending
                }
            } else {
                // If a different column is clicked, start with
                // ascending sort on that new column.
                currentSortKey = sortKey;
                currentSortDirection = 1;
            }

            // Remove visual sort indicators from all headers.
            document.querySelectorAll("th.sortable").forEach((header) => {
                header.classList.remove("asc", "desc");
            });

            // Add a visual indicator (e.g., ▲ / ▼) to the active column,
            // using CSS classes "asc" or "desc"
            if (currentSortKey) {
                const active = document.querySelector(`th[data-sort-key="${currentSortKey}"]`);
                if (active) {
                    if (currentSortDirection === 1) active.classList.add("asc");
                    if (currentSortDirection === -1) active.classList.add("desc");
                }
            }

            // Reload unicorns with the current filters,
            // but this time apply the new sort settings.
            loadAllUnicorns(buildQueryFromFilters());
        });
    });

    // ------------------------------------------------------
    // Column visibility toggles:
    // Whenever any checkbox changes, update the visibility
    // of the corresponding table column.
    //
    // Put the checkboxes into an array and loop through.
    // If a checkbox is null (missing), skip it.
    // ------------------------------------------------------
    [toggleName, toggleWeight, toggleLoves, toggleVampires, toggleGender, toggleVaccinated]
        .forEach((checkbox) => {
            checkbox.addEventListener("change", () => {
                updateColumnVisibility();
            });
        });

    // ------------------------------------------------------
    // Initial data load when the page first finishes loading.
    // No query string → fetches /unicorns (all unicorns).
    // ------------------------------------------------------
    loadAllUnicorns("");
});

// ----------------------------------------------------------
// updateColumnVisibility
//
// Reads each column toggle checkbox and shows/hides all cells
// (<th> and <td>) with the matching data-column attribute.
//
// Example:
//   If the "Name" checkbox is unchecked, we hide all elements
//   like <td data-column="name"> and <th data-column="name">.
// ----------------------------------------------------------
function updateColumnVisibility() {
    // Configuration array describing each column and its checkbox.
    const columns = [
        { key: "name", checkboxId: "toggleName" },
        { key: "weight", checkboxId: "toggleWeight" },
        { key: "loves", checkboxId: "toggleLoves" },
        { key: "vampires", checkboxId: "toggleVampires" },
        { key: "gender", checkboxId: "toggleGender" },
        { key: "vaccinated", checkboxId: "toggleVaccinated" },
    ];

    // Loop through each column definition.
    columns.forEach(({ key, checkboxId }) => {
        // Find the checkbox for this column.
        const checkbox = document.getElementById(checkboxId);
        if (!checkbox) return; // if it's missing, skip safely.

        const shouldShow = checkbox.checked; // true / false

        // Select all elements with data-column="key"
        // (this matches both headers and cells).
        const cells = document.querySelectorAll(`[data-column="${key}"]`);

        // Show or hide each matching cell via CSS `display`.
        cells.forEach((cell) => {
            cell.style.display = shouldShow ? "" : "none";
        });
    });
}

// ----------------------------------------------------------
// handleCreateUnicorn
//
// Reads values from the "Create unicorn" form, builds a JSON
// body and sends it to the backend via POST /unicorns.
// On success, reloads the table.
// ----------------------------------------------------------
async function handleCreateUnicorn() {
    clearMessage(); // Clear any previous messages (error/success/info).

    // Grab input elements from the DOM.
    const nameInput = document.getElementById("createName");
    const dobInput = document.getElementById("createDob");
    const lovesInput = document.getElementById("createLoves");
    const weightInput = document.getElementById("createWeight");
    const vampiresInput = document.getElementById("createVampires");
    const genderInput = document.getElementById("createGender");
    const vaccinatedInput = document.getElementById("createVaccinated");

    // Read the string values out of inputs.
    // `.trim()` removes leading/trailing whitespace.
    const name = nameInput.value.trim();
    const dobRaw = dobInput.value.trim();
    const lovesRaw = lovesInput.value.trim();
    const weightRaw = weightInput.value.trim();
    const vampiresRaw = vampiresInput.value.trim();
    const gender = genderInput.value.trim().toUpperCase();
    const vaccinated = vaccinatedInput.checked; // checkbox → boolean

    // Basic validation: name is required.
    if (!name) {
        setMessage("Name is required to create a unicorn.", "error");
        return;
    }

    // Parse loves into an array of words, split on whitespace.
    let lovesArray = [];
    if (lovesRaw !== "") {
        lovesArray = lovesRaw
            .split(/\s+/)          // split on one-or-more whitespace characters
            .map((s) => s.trim())  // trim each piece
            .filter((s) => s.length > 0); // remove empty strings
    }

    // Convert numeric fields from strings to numbers, if provided.
    // If input is empty string (""), we leave them `undefined` so
    // we can omit them from the JSON body.
    const weight = weightRaw !== "" ? Number(weightRaw) : undefined;
    const vampires = vampiresRaw !== "" ? Number(vampiresRaw) : undefined;

    // Build the JSON body that will be sent to the server.
    // Keys here match your Mongoose schema fields.
    const newUnicornData = {
        name: name,
        dob: dobRaw !== "" ? dobRaw : undefined,
        loves: lovesArray,
        weight: weight,
        vampires: vampires,
        gender: gender || undefined, // if gender is "", use undefined
        vaccinated: vaccinated,
    };

    try {
        // Send a POST request to /unicorns with a JSON body.
        // `fetch` returns a Promise; we `await` its completion.
        const response = await fetch("/unicorns", {
            method: "POST",
            headers: {
                "Content-Type": "application/json", // tell server it's JSON
            },
            body: JSON.stringify(newUnicornData),   // convert JS object to JSON string
        });

        // If the response status is not 2xx, treat it as an error.
        if (!response.ok) {
            let errorMessage = `Server responded with status ${response.status}`;
            try {
                const errorBody = await response.json();
                if (errorBody && errorBody.error) {
                    errorMessage = errorBody.error;
                }
            } catch {
                // If JSON parsing fails, ignore and keep default error message.
            }
            throw new Error(errorMessage);
        }

        // Parse the JSON response into a JS object.
        const createdUnicorn = await response.json();

        // Display a success message to the user.
        setMessage(`Created unicorn "${createdUnicorn.name}".`, "success");

        // Reset the create form back to default values.
        document.getElementById("createUnicornForm").reset();

        // Reload all unicorns to show the new one in the table.
        loadAllUnicorns("");
    } catch (error) {
        console.error("Error creating unicorn:", error);
        setMessage("Could not create unicorn. Check the server and try again.", "error");
    }
}

// ----------------------------------------------------------
// handleUpdateUnicorn
//
// Similar to handleCreateUnicorn, but:
//   - uses PUT /unicorns/:name
//   - updates an existing unicorn based on currentEditName.
// ----------------------------------------------------------
async function handleUpdateUnicorn() {
    // If a unicorn isn't selected, don't update anything
    if (!currentEditName) {
        setMessage("No unicorn selected to update.", "error");
        return;
    }

    clearMessage();

    // Read values from the edit form inputs.
    const dobRaw = document.getElementById("editDob").value.trim();
    const lovesRaw = document.getElementById("editLoves").value.trim();
    const weightRaw = document.getElementById("editWeight").value.trim();
    const vampiresRaw = document.getElementById("editVampires").value.trim();
    const gender = document.getElementById("editGender").value.trim();
    const vaccinated = document.getElementById("editVaccinated").checked;

    let lovesArray = [];
    if (lovesRaw !== "") {
        lovesArray = lovesRaw
            .split(/\s+/)
            .map((s) => s.trim())
            .filter((s) => s.length > 0);
    }

    const weight = weightRaw !== "" ? Number(weightRaw) : undefined;
    const vampires = vampiresRaw !== "" ? Number(vampiresRaw) : undefined;

    // Build the partial update body.
    // Any undefined field is essentially "don't change".
    const updatedData = {
        dob: dobRaw !== "" ? dobRaw : undefined,
        loves: lovesArray,
        weight: weight,
        vampires: vampires,
        gender: gender || undefined,
        vaccinated: vaccinated,
    };

    try {
        // PUT to /unicorns/:name, where :name is currentEditName.
        const response = await fetch(`/unicorns/${encodeURIComponent(currentEditName)}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(updatedData),
        });

        if (!response.ok) {
            let errorMessage = `Server responded with status ${response.status}`;
            try {
                const errorBody = await response.json();
                if (errorBody && errorBody.error) {
                    errorMessage = errorBody.error;
                }
            } catch {
            }
            throw new Error(errorMessage);
        }

        const updatedUnicorn = await response.json();
        setMessage(`Updated unicorn "${updatedUnicorn.name}".`, "success");

        // Hide and clear the edit form.
        clearEditForm();

        // Reload with the current filters 
        loadAllUnicorns(buildQueryFromFilters());
    } catch (error) {
        console.error("Error updating unicorn:", error);
        setMessage("Could not update unicorn. Check the server and try again.", "error");
    }
}

// ----------------------------------------------------------
// handleDeleteUnicorn
//
// Sends a DELETE request to /unicorns/:name for the given name,
// after confirming with the user.
// ----------------------------------------------------------
async function handleDeleteUnicorn(unicornName) {
    if (!unicornName) {
        setMessage("Cannot delete unicorn without a name.", "error");
        return;
    }

    // Built-in browser confirm dialog. Returns true/false.
    const confirmed = window.confirm(`Are you sure you want to delete "${unicornName}"?`);
    if (!confirmed) return;

    clearMessage();

    try {
        const response = await fetch(`/unicorns/${encodeURIComponent(unicornName)}`, {
            method: "DELETE",
        });

        if (!response.ok) {
            let errorMessage = `Server responded with status ${response.status}`;
            try {
                const errorBody = await response.json();
                if (errorBody && errorBody.error) {
                    errorMessage = errorBody.error;
                }
            } catch {
            }
            throw new Error(errorMessage);
        }

        setMessage(`Deleted unicorn "${unicornName}".`, "success");

        // If editing the same unicorn, clear the edit form.
        if (currentEditName === unicornName) {
            clearEditForm();
        }

        // Reload table with current filters.
        loadAllUnicorns(buildQueryFromFilters());
    } catch (error) {
        console.error("Error deleting unicorn:", error);
        setMessage("Could not delete unicorn. Check the server and try again.", "error");
    }
}

// ----------------------------------------------------------
// beginEditUnicorn
//
// When the "Edit" button is clicked for a row, this function
// fills the edit form with that unicorn's data and shows the form.
// ----------------------------------------------------------
function beginEditUnicorn(unicorn) {
    // Remember the unicorn being edited
    currentEditName = unicorn.name;

    const editForm = document.getElementById("editUnicornForm");
    const editHint = document.getElementById("editHint");

    // Populate edit form fields.
    document.getElementById("editName").value = unicorn.name ?? "";
    document.getElementById("editDob").value = unicorn.dob
        ? new Date(unicorn.dob).toISOString().slice(0, 10) // format: YYYY-MM-DD
        : "";
    document.getElementById("editLoves").value = Array.isArray(unicorn.loves)
        ? unicorn.loves.join(" ")
        : "";
    document.getElementById("editWeight").value = unicorn.weight != null ? String(unicorn.weight) : "";
    document.getElementById("editVampires").value = unicorn.vampires != null ? String(unicorn.vampires) : "";
    document.getElementById("editGender").value = unicorn.gender ?? "";
    document.getElementById("editVaccinated").checked = unicorn.vaccinated === true;

    // Show the edit form and update the hint text.
    editForm.style.display = "";
    editHint.textContent = `Editing unicorn "${unicorn.name}".`;
}

// ----------------------------------------------------------
// clearEditForm
//
// Resets and hides the edit form, and clears `currentEditName`.
// ----------------------------------------------------------
function clearEditForm() {
    currentEditName = null;
    const editForm = document.getElementById("editUnicornForm");
    const editHint = document.getElementById("editHint");

    editForm.reset();
    editForm.style.display = "none";
    editHint.textContent = "Select a unicorn from the table to edit.";
}

// ----------------------------------------------------------
// buildQueryFromFilters
//
// Reads filter inputs and constructs a query string like:
//   "?name=Rooooodles&weightGreaterThan=100&vaccinated=true"
//
// Only includes parameters that the user actually filled.
// ----------------------------------------------------------
function buildQueryFromFilters() {
    const nameValue = document.getElementById("filterName").value.trim();
    const lovesRaw = document.getElementById("filterLoves").value.trim();
    const minWeightValue = document.getElementById("filterMinWeight").value.trim();
    const maxWeightValue = document.getElementById("filterMaxWeight").value.trim();
    const minVampiresValue = document.getElementById("filterMinVampires").value.trim();
    const vaccinatedValue = document.getElementById("filterVaccinated").value;

    // URLSearchParams helps build query strings safely.
    const params = new URLSearchParams();

    if (nameValue !== "") {
        params.set("name", nameValue);
    }

    if (lovesRaw !== "") {
        const lovesArray = lovesRaw
            .split(/\s+/)
            .map(s => s.trim())
            .filter(s => s.length > 0);

        // The backend expects comma-separated loves values.
        const lovesQueryString = lovesArray.join(",");
        params.set("loves", lovesQueryString);
    }

    if (minWeightValue !== "") {
        params.set("weightGreaterThan", minWeightValue);
    }

    if (maxWeightValue !== "") {
        params.set("weightLessThan", maxWeightValue);
    }

    if (minVampiresValue !== "") {
        params.set("vampiresGreaterThan", minVampiresValue);
    }

    if (vaccinatedValue !== "") {
        params.set("vaccinated", vaccinatedValue);
    }

    const queryString = params.toString(); // e.g. "name=Rooooodles&vaccinated=true"
    return queryString ? `?${queryString}` : "";
}

// ----------------------------------------------------------
// loadAllUnicorns
//
// Fetches unicorns from the backend, optionally using a query
// string for filters, then applies sorting and renders the table.
// ----------------------------------------------------------
async function loadAllUnicorns(queryString = "") {
    clearMessage();
    setMessage("Loading unicorns...", "info");

    try {
        const url = `/unicorns${queryString}`; // e.g. "/unicorns?name=Stormmane"
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`Server responded with status ${response.status}`);
        }

        // Parse JSON array of unicorns.
        const unicorns = await response.json();

        // Sort the unicorns based on current sort settings.
        const sorted = applySorting(unicorns);

        // Render them into the table.
        renderUnicornTable(sorted);

        setMessage(`Loaded ${unicorns.length} unicorn(s).`, "success");
    } catch (error) {
        console.error("Error loading unicorns:", error);
        setMessage("Could not load unicorns. Check the server console for details.", "error");
    }
}

// ----------------------------------------------------------
// applySorting
//
// Takes an array of unicorn objects and returns a new array
// sorted according to `currentSortKey` and `currentSortDirection`.
// If no sort key is set, returns the original array unchanged.
// ----------------------------------------------------------
function applySorting(unicorns) {
    if (!currentSortKey) {
        return unicorns; // no sorting requested
    }

    // Copy the array so we don't mutate the original.
    const sorted = [...unicorns];

    sorted.sort((a, b) => {
        // Look up the values for the current sort key
        // on both unicorn objects.
        let valA = a[currentSortKey];
        let valB = b[currentSortKey];

        // Handle undefined values: push them to the bottom.
        if (valA === undefined) return 1;
        if (valB === undefined) return -1;

        // For strings, compare in a case-insensitive way.
        if (typeof valA === "string") valA = valA.toLowerCase();
        if (typeof valB === "string") valB = valB.toLowerCase();

        // For arrays (like loves), compare by their length.
        if (Array.isArray(valA)) valA = valA.length;
        if (Array.isArray(valB)) valB = valB.length;

        // Standard comparison:
        // return positive number if A > B, negative if A < B, 0 if equal.
        // We multiply by currentSortDirection (1 or -1)
        // to flip between ascending and descending.
        if (valA > valB) return 1 * currentSortDirection;
        if (valA < valB) return -1 * currentSortDirection;
        return 0;
    });

    return sorted;
}

// ----------------------------------------------------------
// renderUnicornTable
//
// Takes an array of unicorns and renders them into the table
// body (<tbody>) in index.html. Also hooks up Edit/Delete buttons
// and re-applies column visibility settings.
// ----------------------------------------------------------
function renderUnicornTable(unicornArray) {
    const tablebody = document.getElementById("unicornTableBody");

    // Clear any existing rows.
    tablebody.innerHTML = "";

    // If the array is empty or not an array, show a single row
    // that says "No unicorns found."
    if (!Array.isArray(unicornArray) || unicornArray.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = 7; // span all 7 columns (6 data + 1 action)
        cell.textContent = "No unicorns found.";
        row.appendChild(cell);
        tablebody.appendChild(row);
        return;
    }

    // For each unicorn object, create a table row.
    unicornArray.forEach((unicorn) => {
        const row = document.createElement("tr");

        // Format loves as a comma-separated string for display.
        const lovesDisplay = Array.isArray(unicorn.loves)
            ? unicorn.loves.join(", ")
            : "";

        // Convert vaccinated boolean into "Yes"/"No"/"" for display.
        const vaccinatedDisplay =
            unicorn.vaccinated === true ? "Yes" :
                unicorn.vaccinated === false ? "No" :
                    "";

        // Build the HTML cells for the row using template literals.
        // data-column attributes are used by
        // updateColumnVisibility to hide/show entire columns.
        row.innerHTML = `
    <td data-column="name">${escapeHtml(unicorn.name ?? "")}</td>
    <td data-column="weight">${escapeHtml(unicorn.weight != null ? String(unicorn.weight) : "")}</td>
    <td data-column="loves">${escapeHtml(lovesDisplay)}</td>
    <td data-column="vampires">${escapeHtml(unicorn.vampires != null ? String(unicorn.vampires) : "")}</td>
    <td data-column="gender">${escapeHtml(unicorn.gender ? unicorn.gender.toUpperCase() : "")}</td>
    <td data-column="vaccinated">${escapeHtml(vaccinatedDisplay)}</td>
    <td>
        <button type="button" class="edit-btn">Edit</button>
        <button type="button" class="delete-btn">Delete</button>
    </td>
`;

        // Wire the "Edit" and "Delete" buttons
        const editButton = row.querySelector(".edit-btn");
        const deleteButton = row.querySelector(".delete-btn");

        editButton.addEventListener("click", () => {
            beginEditUnicorn(unicorn);
        });

        deleteButton.addEventListener("click", () => {
            handleDeleteUnicorn(unicorn.name);
        });

        // Add the row to the table body.
        tablebody.appendChild(row);
    });

    // After rendering all rows, ensure column visibility
    // matches the current toggle checkboxes.
    updateColumnVisibility();
}

// ----------------------------------------------------------
// setMessage
//
// Displays a message in the #messageArea element.
// `type` can be "error", "success", or anything else.
// CSS classes change the color/styling.
// ----------------------------------------------------------
function setMessage(text, type) {
    const area = document.getElementById("messageArea");
    area.textContent = text;

    // Remove previous state classes.
    area.classList.remove("error", "success");

    // Add the appropriate class based on type.
    if (type === "error") {
        area.classList.add("error");
    } else if (type === "success") {
        area.classList.add("success");
    }
}

// ----------------------------------------------------------
// clearMessage
//
// Clears any text and styling from the message area.
// ----------------------------------------------------------
function clearMessage() {
    const area = document.getElementById("messageArea");
    area.textContent = "";
    area.classList.remove("error", "success");
}

// ----------------------------------------------------------
// escapeHtml
//
// Safely escapes special HTML characters in a string to
// prevent HTML injection / XSS issues when inserting raw
// text into innerHTML.
//
// For example, "<script>" becomes "&lt;script&gt;".
// ----------------------------------------------------------
function escapeHtml(value) {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}
