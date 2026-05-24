let currentTab = "";
let startTime = Date.now();

async function saveActivity() {
    if (!currentTab) return;

    const timeSpent = Math.floor((Date.now() - startTime) / 1000);

    if (timeSpent < 2) return;

    try {
        console.log("Saving:", currentTab, timeSpent);

        const response = await fetch("http://127.0.0.1:5000/api/activity", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                website: currentTab,
                timeSpent
            })
        });

        const data = await response.json();

        console.log("Activity Saved:", data);
    } catch (error) {
        console.log("Tracking Error:", error);
    }
}

async function updateTab(tabId) {
    try {
        const tab = await chrome.tabs.get(tabId);

        if (tab.url) {
            currentTab = tab.url;
            startTime = Date.now();

            console.log("Now Tracking:", currentTab);
        }
    } catch (error) {
        console.log("Tab Update Error:", error);
    }
}

// Tab switch
chrome.tabs.onActivated.addListener(async (activeInfo) => {
    await saveActivity();
    await updateTab(activeInfo.tabId);
});

// URL change / refresh
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo) => {
    if (changeInfo.status === "complete") {
        await saveActivity();
        await updateTab(tabId);
    }
});

// Browser close/minimize
chrome.runtime.onSuspend.addListener(async () => {
    await saveActivity();
});