import os
import json
import logging
from langchain_core.prompts import PromptTemplate
from langchain_google_genai import ChatGoogleGenerativeAI
from models.schemas import ScreenerQuery
from pydantic import ValidationError

logger = logging.getLogger(__name__)

class MagicFilterParser:
    def __init__(self):
        api_key = os.getenv("GEMINI_API_KEY")
        self.llm = ChatGoogleGenerativeAI(
            model="gemini-2.5-flash",
            google_api_key=api_key,
            temperature=0.0
        )
        
        self.system_prompt = """
        You are an expert quantitative developer and AI parser.
        Convert the user's natural language request into a strict JSON object that matches the ScreenerQuery schema.
        
        Valid Fields: "close", "volume", "market_cap_cr", "pe", "change", "dividend_yield", "revenue_growth"
        Valid Operators: ">", "<", "=", ">=", "<="
        
        ScreenerQuery Schema:
        {{
            "operator": "AND" | "OR",
            "conditions": [
                {{
                    "field": "string (one of valid fields)",
                    "operator": "string",
                    "value": float (optional, use if comparing to a static number),
                    "field_ref": "string (optional, use if comparing against another field)"
                }}
            ]
        }}
        
        Rules:
        - "breakout" generally implies close > sma_50 and high volume.
        - "golden cross" implies sma_50 > sma_200.
        - Return ONLY raw JSON. No markdown tags. No explanations.
        
        User Query: {query}
        JSON Output:
        """
        
        self.prompt = PromptTemplate(
            template=self.system_prompt,
            input_variables=["query"]
        )
        
        self.chain = self.prompt | self.llm

    def parse_query(self, query: str) -> ScreenerQuery:
        """
        Parse natural language into a ScreenerQuery object.
        """
        try:
            result = self.chain.invoke({"query": query})
            # Clean up the output if the LLM includes markdown
            raw_text = result.content.strip()
            if raw_text.startswith("```json"):
                raw_text = raw_text[7:]
            if raw_text.endswith("```"):
                raw_text = raw_text[:-3]
                
            parsed_json = json.loads(raw_text)
            
            # Validate using Pydantic
            screener_query = ScreenerQuery(**parsed_json)
            return screener_query
            
        except ValidationError as e:
            logger.error(f"Pydantic Validation Error during AI Parse: {e}")
            raise ValueError(f"AI could not parse the query into a valid schema: {e}")
        except Exception as e:
            logger.error(f"AI Parsing Error: {e}")
            raise ValueError("Failed to parse query via AI.")
