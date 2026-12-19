import { useState, useEffect, useCallback } from "react";
import "./App.css";

// 1. Assign 11 to client_id session variable.
// Note: In a production app, this is typically set during the user's login process.
sessionStorage.setItem("client_id", "11");

// Assuming your backend runs on port 5000. If it runs on a different port (like 5001 or 7000), update this!
const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

function App() {
  const [entries, setEntries] = useState([]);
  const [isEditing, setIsEditing] = useState(false);
  const [statusMsg, setStatusMsg] = useState({ type: "", text: "" });

  // 2. Helper function to get the current session Client ID
  const getSessionClientId = () => sessionStorage.getItem("client_id") || "";

  const [formData, setFormData] = useState({
    id: 0,
    clientId: getSessionClientId(), // Initialize from session variable
    clientName: "",
    entryDate: new Date().toISOString().split("T")[0],
    quantity: "",
    rate: "",
    amount: 0,
    remarks: "",
  });

  // const fetchEntries = useCallback(async () => {
  //   try {
  //     const response = await fetch(`${API_BASE_URL}/DataEntries`);
  //     if (!response.ok) throw new Error("Failed to fetch");
  //     const data = await response.json();
  //     setEntries(data);
  //   } catch (error) {
  //     console.error("Error fetching data:", error);
  //   }
  // }, []);

const fetchEntries = useCallback(async () => {
  try {
    // 1. Get the client ID from session storage
    const clientId = sessionStorage.getItem("client_id");

    // Optional: Prevent fetching if no client ID is found
    if (!clientId) {
      console.warn("No client ID found in session.");
      return;
    }

    // 2. Append it as a query parameter to the URL
    const response = await fetch(
      `${API_BASE_URL}/DataEntries?clientId=${clientId}`,
    );

    if (!response.ok) throw new Error("Failed to fetch");
    const data = await response.json();
    setEntries(data);
  } catch (error) {
    console.error("Error fetching data:", error);
  }
}, []);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchEntries();
    }, 0);
    return () => clearTimeout(timeoutId);
  }, [fetchEntries]);

  const resetForm = () => {
    setFormData({
      id: 0,
      clientId: getSessionClientId(), // Reset back to session variable
      clientName: "",
      entryDate: new Date().toISOString().split("T")[0],
      quantity: "",
      rate: "",
      amount: 0,
      remarks: "",
    });
    setIsEditing(false);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    let newFormData = { ...formData, [name]: value };

    if (name === "quantity" || name === "rate") {
      const qty = parseFloat(newFormData.quantity) || 0;
      const rate = parseFloat(newFormData.rate) || 0;
      newFormData.amount = (qty * rate).toFixed(2);
    }

    setFormData(newFormData);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatusMsg({ type: "", text: "" });

    const url = isEditing
      ? `${API_BASE_URL}/DataEntries/${formData.id}`
      : `${API_BASE_URL}/DataEntries`;

    const payload = {
      ...formData,
      // Ensure clientId is parsed safely from the session/state
      clientId: parseInt(formData.clientId) || 0,
      // Convert the date to a strict UTC format for C#
      entryDate: new Date(formData.entryDate).toISOString(),
      quantity: parseFloat(formData.quantity) || 0,
      rate: parseFloat(formData.rate) || 0,
      amount: parseFloat(formData.amount) || 0,
    };

    try {
      const response = await fetch(url, {
        method: isEditing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      // Read the actual error from the C# backend
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Status ${response.status}: ${errorText}`);
      }

      setStatusMsg({
        type: "success",
        text: isEditing
          ? "Entry updated successfully!"
          : "Entry saved successfully!",
      });

      resetForm();
      fetchEntries();
      setTimeout(() => setStatusMsg({ type: "", text: "" }), 3000);
    } catch (error) {
      console.error("Detailed Error:", error);
      setStatusMsg({
        type: "error",
        text:
          error.message === "Failed to fetch"
            ? 'CORS Error: Add app.UseCors("AllowReactApp") to Program.cs'
            : error.message,
      });
    }
  };

  const handleEdit = (entry) => {
    setFormData({
      id: entry.id,
      clientId: entry.clientId, // Inherits the specific entry's client ID when editing
      clientName: entry.clientName,
      entryDate: entry.entryDate.split("T")[0],
      quantity: entry.quantity,
      rate: entry.rate,
      amount: entry.amount,
      remarks: entry.remarks || "",
    });
    setIsEditing(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this entry?")) {
      try {
        const response = await fetch(`${API_BASE_URL}/DataEntries/${id}`, {
          method: "DELETE",
        });
        if (!response.ok) throw new Error("Failed to delete");

        setStatusMsg({ type: "success", text: "Entry deleted successfully!" });
        fetchEntries();
        setTimeout(() => setStatusMsg({ type: "", text: "" }), 3000);
      } catch (error) {
        console.error("Error deleting data:", error);
        setStatusMsg({ type: "error", text: "Failed to delete entry." });
      }
    }
  };

  return (
    <div style={{ padding: "20px", maxWidth: "1200px", margin: "0 auto" }}>
      <h2>{isEditing ? "Edit Data Entry" : "New Data Entry"}</h2>

      {statusMsg.text && (
        <div
          style={{
            padding: "10px",
            marginBottom: "20px",
            borderRadius: "5px",
            color: "#fff",
            backgroundColor:
              statusMsg.type === "success" ? "#4caf50" : "#f44336",
            textAlign: "center",
            fontWeight: "bold",
          }}
        >
          {statusMsg.text}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        style={{ display: "grid", gap: "10px", marginBottom: "30px" }}
      >
        {/* <div>
          <label>Client ID (Session): </label>
          <input
            type="number"
            name="clientId"
            value={formData.clientId}
            readOnly // 3. Made Read-Only so users can't override the session
            style={{ backgroundColor: "#eee", cursor: "not-allowed" }}
          />
        </div> */}
        <input type="hidden" name="clientId" value={formData.clientId} />
        <div>
          <label>Client Name: </label>
          <input
            type="text"
            name="clientName"
            value={formData.clientName}
            onChange={handleInputChange}
            required
          />
        </div>
        <div>
          <label>Entry Date: </label>
          <input
            type="date"
            name="entryDate"
            value={formData.entryDate}
            onChange={handleInputChange}
            required
          />
        </div>
        <div>
          <label>Quantity: </label>
          <input
            type="number"
            step="any"
            name="quantity"
            value={formData.quantity}
            onChange={handleInputChange}
            required
          />
        </div>
        <div>
          <label>Rate: </label>
          <input
            type="number"
            step="any"
            name="rate"
            value={formData.rate}
            onChange={handleInputChange}
            required
          />
        </div>
        <div>
          <label>Amount (Auto-calculated): </label>
          <input
            type="number"
            name="amount"
            value={formData.amount}
            readOnly
            style={{ backgroundColor: "#eee", cursor: "not-allowed" }}
          />
        </div>
        <div>
          <label>Remarks: </label>
          <textarea
            name="remarks"
            value={formData.remarks}
            onChange={handleInputChange}
          />
        </div>

        <div>
          <button type="submit">
            {isEditing ? "Update Entry" : "Save Entry"}
          </button>
          {isEditing && (
            <button
              type="button"
              onClick={resetForm}
              style={{ marginLeft: "10px" }}
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <hr />

      <h2>Data Entries List</h2>
      <table
        border="1"
        cellPadding="10"
        style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}
      >
        <thead>
          <tr style={{ backgroundColor: "#f4f4f4" }}>
            <th>ID</th>
            <th>Client ID</th>
            <th>Client Name</th>
            <th>Date</th>
            <th>Qty</th>
            <th>Rate</th>
            <th>Amount</th>
            <th>Remarks</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <tr key={entry.id}>
              <td>{entry.id}</td>
              <td>{entry.clientId}</td>
              <td>{entry.clientName}</td>
              <td>{new Date(entry.entryDate).toLocaleDateString()}</td>
              <td>{entry.quantity}</td>
              <td>{entry.rate}</td>
              <td>{entry.amount}</td>
              <td>{entry.remarks}</td>
              <td>
                <button onClick={() => handleEdit(entry)}>Edit</button>
                <button
                  onClick={() => handleDelete(entry.id)}
                  style={{ marginLeft: "5px", color: "red" }}
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default App;