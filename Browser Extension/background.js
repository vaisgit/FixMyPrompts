// background.js
let latestScoreData = {};

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('[FMP Background] Received message:', request.type);
  
  if (request.type === 'GRADE_PROMPT') {
    console.log('[FMP Background] Grading prompt:', request.prompt.substring(0, 50) + '...');
    
    fetch('https://fixmyprompts.com/api/evaluate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: request.prompt })
    })
    .then(async response => {
      console.log('[FMP Background] API response status:', response.status);
      if (!response.ok) {
        const text = await response.text();
        console.error('[FMP Background] API error:', response.status, text);
        // Only keep essential error handling
        throw new Error('Network response was not ok: ' + response.status + ' ' + text);
      }
      return response.json();
    })
    .then(data => {
      console.log('[FMP Background] API success, data:', data);
      latestScoreData = { ...data, prompt: request.prompt };
      chrome.tabs.sendMessage(sender.tab.id, { type: 'PROMPT_SCORE', ...latestScoreData });
    })
    .catch(error => {
      console.error('[FMP Background] API failed:', error.message);
      chrome.tabs.sendMessage(sender.tab.id, { type: 'PROMPT_SCORE_ERROR', error: error.message });
    });
    return true; 
  }
  if (request.type === 'GET_LATEST_SCORE') {
    sendResponse(latestScoreData);
    return true;
  }
  return true;
}); 