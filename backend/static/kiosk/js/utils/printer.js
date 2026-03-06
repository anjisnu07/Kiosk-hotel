/* =========================================================
   printer.js — sends receipt data to the local print server
   The print server (print_server.py) runs on port 6789.
   In Stage 1 this is a no-op; wired in Stage 5.
   ========================================================= */
const Printer = {
  PRINT_SERVER: 'http://localhost:6789',

  async printReceipt(receiptData) {
    try {
      const res = await fetch(`${this.PRINT_SERVER}/print`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(receiptData),
      });
      const json = await res.json();
      return json.success === true;
    } catch {
      // Print server not running (expected in Stage 1)
      console.info('[Printer] Print server not available — skipping receipt print.');
      return false;
    }
  },

  async isOnline() {
    try {
      await fetch(`${this.PRINT_SERVER}/status`, { method: 'GET' });
      return true;
    } catch {
      return false;
    }
  },
};
