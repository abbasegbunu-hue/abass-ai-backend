const http = require("http");

const PORT = process.env.PORT || 3000;
const API_KEY = process.env.GEMINI_API_KEY;

const server = http.createServer(async (req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");

    if (req.method === "OPTIONS") {
        res.writeHead(204);
        return res.end();
    }

    if (req.method === "POST" && req.url === "/api/chat") {
        if (!API_KEY) {
            res.writeHead(500, {"Content-Type": "application/json"});
            return res.end(JSON.stringify({
                error: "AI service is not configured."
            }));
        }

        let body = "";

        req.on("data", chunk => body += chunk);

        req.on("end", async () => {
            try {
                const data = JSON.parse(body);

                if (!data.message) {
                    throw new Error("Please enter a message.");
                }

                const response = await fetch(
                    "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                            "x-goog-api-key": API_KEY
                        },
                        body: JSON.stringify({
                            system_instruction: {
                                parts: [{
                                    text: "You are ABASS AI, a friendly and intelligent personal AI assistant. Help with education, technology, writing, creativity and everyday questions."
                                }]
                            },
                            contents: [{
                                role: "user",
                                parts: [{text: data.message}]
                            }]
                        })
                    }
                );

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(result.error?.message || "AI request failed.");
                }

                const answer = result.candidates?.[0]?.content?.parts
                    ?.map(part => part.text || "")
                    .join("") || "No response generated.";

                res.writeHead(200, {"Content-Type": "application/json"});
                res.end(JSON.stringify({reply: answer}));

            } catch (error) {
                res.writeHead(500, {"Content-Type": "application/json"});
                res.end(JSON.stringify({error: error.message}));
            }
        });

        return;
    }

    res.writeHead(404, {"Content-Type": "application/json"});
    res.end(JSON.stringify({error: "Not found"}));
});

server.listen(PORT, () => {
    console.log("ABASS AI server running on port " + PORT);
});
