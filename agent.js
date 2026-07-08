const puppeteer = require('puppeteer');
const fs = require('fs');

// Helper for colored console output to make the demo video look awesome
const log = {
    info: (msg) => console.log(`\x1b[36m[AGENT INFO]\x1b[0m ${msg}`),
    action: (msg) => console.log(`\x1b[35m[AGENT ACTION]\x1b[0m ${msg}`),
    success: (msg) => console.log(`\x1b[32m[AGENT SUCCESS]\x1b[0m ${msg}`),
    error: (msg) => console.log(`\x1b[31m[AGENT ERROR]\x1b[0m ${msg}`)
};

// Sleep helper to slow down the agent so the user can see it in the demo video
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function runAutonomousAgent(searchQuery) {
    log.info(`Initializing Autonomous Agent...`);
    log.info(`Task Objective: Research "${searchQuery}" and extract the main summary.`);

    // Launch a visible browser so it can be recorded for the hackathon submission
    log.action('Launching browser instance...');
    const browser = await puppeteer.launch({ 
        headless: false, // Must be false for the demo video!
        defaultViewport: null,
        args: ['--start-maximized'],
        channel: 'chrome' // Uses your system's default Chrome installation
    });
    
    const page = await browser.newPage();

    try {
        // STEP 1: Navigate to Search Engine
        log.action('Navigating to DuckDuckGo search engine...');
        await page.goto('https://duckduckgo.com', { waitUntil: 'networkidle2' });
        await sleep(1500);

        // STEP 2: Type Query and Search
        log.action(`Typing search query: "${searchQuery}"`);
        await page.type('#searchbox_input', searchQuery, { delay: 100 });
        await sleep(500);
        
        log.action('Pressing Enter to submit search...');
        await page.keyboard.press('Enter');
        await page.waitForNavigation({ waitUntil: 'networkidle2' });
        await sleep(2000);

        // STEP 3: Find and Click the first organic search result
        log.action('Scanning search results for the most relevant link...');
        
        // Wait for results to load
        await page.waitForSelector('[data-testid="result-title-a"]');
        
        // Get the title and URL of the first result
        const firstResult = await page.evaluate(() => {
            const el = document.querySelector('[data-testid="result-title-a"]');
            return { title: el.innerText, href: el.href };
        });
        
        log.info(`Target Acquired: "${firstResult.title}"`);
        log.action(`Clicking link: ${firstResult.href}`);
        
        // Click and wait for the target page to load
        await Promise.all([
            page.waitForNavigation({ waitUntil: 'networkidle2' }),
            page.click('[data-testid="result-title-a"]')
        ]);
        await sleep(2000);

        // STEP 4: Extract Information (Scraping paragraph text)
        log.action('Analyzing page structure and extracting main content...');
        
        const extractedText = await page.evaluate(() => {
            // Grab the first 3 readable paragraphs
            const paragraphs = Array.from(document.querySelectorAll('p'));
            let text = '';
            let count = 0;
            for (let p of paragraphs) {
                const content = p.innerText.trim();
                if (content.length > 100) { // Only grab substantial paragraphs
                    text += content + '\n\n';
                    count++;
                }
                if (count >= 3) break;
            }
            return text || "No substantial text could be extracted.";
        });

        await sleep(1000);

        // STEP 5: Save Report
        log.action('Compiling research report...');
        const reportContent = `AUTONOMOUS AGENT RESEARCH REPORT\n` +
                              `================================\n` +
                              `Query: ${searchQuery}\n` +
                              `Source: ${firstResult.title}\n` +
                              `URL: ${firstResult.href}\n\n` +
                              `EXTRACTED SUMMARY:\n` +
                              `------------------\n${extractedText}`;
                              
        fs.writeFileSync('research_report.txt', reportContent);
        
        log.success('Task Completed Successfully!');
        log.success('Results saved to "research_report.txt"');

    } catch (error) {
        log.error(`Task failed: ${error.message}`);
    } finally {
        log.action('Shutting down browser and cleaning up...');
        await sleep(3000); // Leave browser open for 3 seconds before closing so it looks good on video
        await browser.close();
        log.info('Agent sequence terminated.');
    }
}

// Get query from command line args, or use default
const args = process.argv.slice(2);
const query = args.length > 0 ? args.join(' ') : 'Artificial Intelligence timeline';

runAutonomousAgent(query);