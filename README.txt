Account Storage
===============
Coded by Matt Mastowski (gumby.net)

Option 1: One-file app (easy)
-----------------------------
1. Double-click Account-Storage.html.
2. It opens in your browser. Type your account details. They save as you type.
3. Close the tab or window to close the app.
4. Your accounts stay in that browser on that computer. They are not inside the file.
5. Click "Back up to file" to save a .txt backup file. Keep it in a safe place.
6. Click "Load from file" to load a backup. Use this to move accounts to another browser or computer.

Option 2: Local server (optional)
--------------------------------
Use this only if you want to run the app from the source files in this folder.
1. Install Node.js.
2. Open a terminal in this folder and run: npm start
3. Open http://localhost:3017 in your browser.

Note: Accounts saved in Account-Storage.html stay separate from accounts saved with the local server.
Use "Back up to file" and "Load from file" to move accounts between them.

Layout choice
--------------
Use the Layout buttons at the top of the page.
1. Side by side: the form on the left and the list on the right (default).
2. Wide: the form fills the page and the list sits below it.
3. List left: the list on the left and the form on the right.
The app remembers your last choice.

Privacy
-------
Your accounts, including passwords, are saved without encryption.
Anyone who uses this browser or computer can see them.
The backup .txt file has plain passwords.
Keep this notebook and the backup file private. Do not use it on a shared or public computer.
