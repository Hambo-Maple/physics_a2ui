## ADDED Requirements

### Requirement: Chat Module Core Functionality

The system SHALL provide a chat interface that integrates with Zhipu AI API to answer physics questions and provide learning guidance.

#### Scenario: Basic chat interaction
- **WHEN** a user submits a physics question without RAG enabled
- **THEN** the system SHALL send the question to Zhipu AI API
- **AND** return the AI response to the user
- **AND** store the exchange in conversation context

#### Scenario: Chat with context memory
- **WHEN** a user has had previous conversations in the current session
- **THEN** the system SHALL include the last N rounds of conversation (default N=5)
- **AND** the LLM response SHALL reference previous context when relevant
- **AND** the context SHALL be configurable via settings

#### Scenario: Feynman technique explanation
- **WHEN** a user asks for explanation of a physics concept
- **THEN** the system SHALL provide simplified, analogy-based explanations
- **AND** use everyday language where possible
- **AND** include formula representations when relevant

### Requirement: Context Memory Management

The system SHALL maintain configurable conversation context across chat sessions.

#### Scenario: Default context length
- **WHEN** the system is initialized with default configuration
- **THEN** the context memory SHALL store the most recent 5 conversation rounds
- **AND** each round SHALL include user question and AI response

#### Scenario: Configurable context length
- **WHEN** an administrator sets the context memory length to a different value
- **THEN** the system SHALL store the configured number of conversation rounds
- **AND** the minimum value SHALL be 1
- **AND** the maximum value SHALL be 20

#### Scenario: Context reset
- **WHEN** a user requests to clear conversation history
- **THEN** the system SHALL clear all stored context
- **AND** subsequent messages SHALL not include previous context

### Requirement: Visualization Suggestion

The system SHALL provide optional visualization suggestions when relevant to the conversation.

#### Scenario: Automatic visualization suggestion
- **WHEN** a user asks about a physics topic with available visualization
- **THEN** the LLM response SHALL include a visualization suggestion
- **AND** the frontend SHALL display a navigation button
- **AND** clicking the button SHALL navigate to the independent visualization page

#### Scenario: No forced visualization
- **WHEN** a user asks a question without relevant visualization
- **THEN** the system SHALL NOT display visualization suggestions
- **AND** the chat SHALL continue normally

#### Scenario: Direct visualization access
- **WHEN** a user navigates directly to /visual route
- **THEN** the system SHALL display the visualization module home
- **AND** no chat context SHALL be required

### Requirement: Chat API Endpoints

The system SHALL provide RESTful API endpoints for chat functionality.

#### Scenario: Send message endpoint
- **WHEN** a POST request is made to /api/chat/message with a message body
- **THEN** the system SHALL return a JSON response with the AI answer
- **AND** the response SHALL include any visualization suggestions
- **AND** the system SHALL return 200 status on success
- **AND** the system SHALL return 400 status on invalid input

#### Scenario: Get context endpoint
- **WHEN** a GET request is made to /api/chat/context
- **THEN** the system SHALL return the current conversation context
- **AND** the response SHALL include message history up to the configured length

### Requirement: Multi-Scenario Learning Support

The system SHALL support various learning scenarios through chat interaction.

#### Scenario: Knowledge Q&A
- **WHEN** a user asks about physics concepts, formulas, or principles
- **THEN** the system SHALL provide accurate explanations
- **AND** include relevant formulas using MathJax rendering

#### Scenario: Formula derivation
- **WHEN** a user requests derivation of a physics formula
- **THEN** the system SHALL provide step-by-step derivation
- **AND** explain each step clearly

#### Scenario: Learning path recommendation
- **WHEN** a user asks for a learning plan
- **THEN** the system SHALL recommend a sequence of topics based on difficulty
- **AND** suggest prerequisites for advanced topics

### Requirement: Error Handling

The system SHALL handle errors gracefully in the chat module.

#### Scenario: LLM API failure
- **WHEN** the Zhipu AI API is unreachable or returns an error
- **THEN** the system SHALL return a user-friendly error message
- **AND** log the error details for debugging
- **AND** maintain conversation context for retry

#### Scenario: Rate limiting
- **WHEN** the API rate limit is exceeded
- **THEN** the system SHALL inform the user of the limit
- **AND** suggest waiting before retrying
