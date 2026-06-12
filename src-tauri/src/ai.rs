use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AiConfig {
    pub api_key: Option<String>,
    pub api_url: String,
    pub model: String,
    pub configured: bool,
}

pub struct AiEngine {
    config: AiConfig,
}

#[derive(Debug, Serialize)]
struct ChatRequest {
    model: String,
    messages: Vec<ChatMessage>,
    temperature: f32,
    max_tokens: u32,
}

#[derive(Debug, Serialize, Deserialize)]
struct ChatMessage {
    role: String,
    content: String,
}

#[derive(Debug, Deserialize)]
struct ChatResponse {
    choices: Vec<ChatChoice>,
}

#[derive(Debug, Deserialize)]
struct ChatChoice {
    message: ChatMessage,
}

impl AiEngine {
    pub fn new() -> Self {
        Self {
            config: AiConfig {
                api_key: None,
                api_url: "https://api.openai.com/v1".to_string(),
                model: "gpt-4o-mini".to_string(),
                configured: false,
            },
        }
    }

    pub fn configure(&mut self, api_key: String, api_url: Option<String>, model: Option<String>) {
        self.config.api_key = Some(api_key);
        if let Some(url) = api_url {
            self.config.api_url = url;
        }
        if let Some(m) = model {
            self.config.model = m;
        }
        self.config.configured = true;
    }

    pub fn get_config(&self) -> AiConfig {
        AiConfig {
            api_key: self.config.api_key.as_ref().map(|k| {
                if k.len() > 8 {
                    format!("{}...{}", &k[..4], &k[k.len()-4..])
                } else {
                    "****".to_string()
                }
            }),
            api_url: self.config.api_url.clone(),
            model: self.config.model.clone(),
            configured: self.config.configured,
        }
    }

    pub fn get_api_key(&self) -> Option<String> {
        self.config.api_key.clone()
    }

    pub async fn generate_sql_static(
        api_key: &str,
        api_url: &str,
        model: &str,
        prompt: &str,
        schema_context: &str,
    ) -> Result<String, String> {
        let client = reqwest::Client::new();

        let system_prompt = format!(
            "You are an expert SQL assistant. Given a database schema and a natural language question, \
             generate the appropriate SQL query. Return ONLY the SQL query, no explanations or markdown formatting.\n\n{}",
            schema_context
        );

        let request = ChatRequest {
            model: model.to_string(),
            messages: vec![
                ChatMessage {
                    role: "system".to_string(),
                    content: system_prompt,
                },
                ChatMessage {
                    role: "user".to_string(),
                    content: prompt.to_string(),
                },
            ],
            temperature: 0.1,
            max_tokens: 2000,
        };

        let url = format!("{}/chat/completions", api_url);

        let response = client
            .post(&url)
            .header("Authorization", format!("Bearer {}", api_key))
            .header("Content-Type", "application/json")
            .json(&request)
            .send()
            .await
            .map_err(|e| format!("AI request failed: {}", e))?;

        if !response.status().is_success() {
            let status = response.status();
            let body = response.text().await.unwrap_or_default();
            return Err(format!("AI API error ({}): {}", status, body));
        }

        let chat_response: ChatResponse = response
            .json()
            .await
            .map_err(|e| format!("Failed to parse AI response: {}", e))?;

        chat_response
            .choices
            .first()
            .map(|c| c.message.content.trim().to_string())
            .ok_or_else(|| "No response from AI".to_string())
    }

    pub async fn explain_query_static(
        api_key: &str,
        api_url: &str,
        model: &str,
        sql: &str,
    ) -> Result<String, String> {
        let client = reqwest::Client::new();

        let request = ChatRequest {
            model: model.to_string(),
            messages: vec![
                ChatMessage {
                    role: "system".to_string(),
                    content: "You are an expert SQL assistant. Explain the given SQL query in clear, \
                              concise terms. Describe what the query does, step by step. Keep it brief."
                        .to_string(),
                },
                ChatMessage {
                    role: "user".to_string(),
                    content: format!("Explain this SQL query:\n\n{}", sql),
                },
            ],
            temperature: 0.3,
            max_tokens: 1000,
        };

        let url = format!("{}/chat/completions", api_url);

        let response = client
            .post(&url)
            .header("Authorization", format!("Bearer {}", api_key))
            .header("Content-Type", "application/json")
            .json(&request)
            .send()
            .await
            .map_err(|e| format!("AI request failed: {}", e))?;

        if !response.status().is_success() {
            let status = response.status();
            let body = response.text().await.unwrap_or_default();
            return Err(format!("AI API error ({}): {}", status, body));
        }

        let chat_response: ChatResponse = response
            .json()
            .await
            .map_err(|e| format!("Failed to parse AI response: {}", e))?;

        chat_response
            .choices
            .first()
            .map(|c| c.message.content.trim().to_string())
            .ok_or_else(|| "No response from AI".to_string())
    }
}
