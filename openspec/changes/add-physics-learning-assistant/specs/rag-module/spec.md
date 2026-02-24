## ADDED Requirements

### Requirement: RAG Toggle Control

The system SHALL provide a manual toggle for enabling/disabling RAG functionality.

#### Scenario: Enable RAG via UI
- **WHEN** a user toggles the RAG switch to ON
- **THEN** the system SHALL send a POST request to /api/rag/toggle
- **AND** update the RAG state to enabled
- **AND** subsequent chat messages SHALL include RAG retrieval

#### Scenario: Disable RAG via UI
- **WHEN** a user toggles the RAG switch to OFF
- **THEN** the system SHALL send a POST request to /api/rag/toggle
- **AND** update the RAG state to disabled
- **AND** subsequent chat messages SHALL NOT include RAG retrieval

#### Scenario: Check RAG status
- **WHEN** a GET request is made to /api/rag/status
- **THEN** the system SHALL return the current RAG enabled state
- **AND** return the number of uploaded knowledge base files

### Requirement: Knowledge Base Upload

The system SHALL allow users to upload physics knowledge base files for RAG retrieval.

#### Scenario: Upload knowledge base file
- **WHEN** a user uploads a file through the upload component
- **THEN** the system SHALL validate the file type (PDF, TXT, MD)
- **AND** store the file content in memory
- **AND** return a success confirmation with file metadata

#### Scenario: Upload with RAG disabled
- **WHEN** a user uploads a file while RAG is disabled
- **THEN** the system SHALL accept and store the file
- **AND** notify the user that RAG needs to be enabled to use the file

#### Scenario: Invalid file type
- **WHEN** a user uploads an unsupported file type
- **THEN** the system SHALL reject the upload
- **AND** return an error message listing supported types

#### Scenario: File size limit
- **WHEN** a user uploads a file exceeding the size limit (10MB default)
- **THEN** the system SHALL reject the upload
- **AND** return an error message indicating the size limit

### Requirement: RAG Retrieval Integration

The system SHALL integrate RAG retrieval results into chat responses when enabled.

#### Scenario: RAG-enhanced response
- **WHEN** RAG is enabled and knowledge base files exist
- **AND** a user submits a question
- **THEN** the system SHALL send the query and knowledge base to the RAG interface
- **AND** include retrieved context in the LLM prompt
- **AND** the LLM response SHALL reference knowledge base content

#### Scenario: RAG disabled response
- **WHEN** RAG is disabled
- **AND** a user submits a question
- **THEN** the system SHALL NOT invoke the RAG interface
- **AND** the LLM response SHALL be based on training knowledge only

#### Scenario: No relevant knowledge found
- **WHEN** RAG is enabled but no relevant content is found
- **THEN** the system SHALL inform the user that no relevant content was found
- **AND** fall back to standard LLM response

### Requirement: RAG Interface Abstraction

The system SHALL provide an abstract RAG interface to support multiple implementation types.

#### Scenario: RESTful RAG implementation
- **WHEN** a RAG service with RESTful API is configured
- **THEN** the system SHALL make HTTP POST requests to the RAG endpoint
- **AND** parse JSON responses with search results
- **AND** handle HTTP errors gracefully

#### Scenario: gRPC RAG implementation (future)
- **WHEN** a RAG service with gRPC interface is configured
- **THEN** the system SHALL use the gRPC client for retrieval
- **AND** deserialize protocol buffer responses
- **AND** handle gRPC status codes

#### Scenario: Mock RAG for testing
- **WHEN** no RAG service is configured
- **THEN** the system SHALL use a mock implementation
- **AND** return simulated retrieval results for testing

### Requirement: RAG API Endpoints

The system SHALL provide RESTful API endpoints for RAG functionality.

#### Scenario: Toggle RAG endpoint
- **WHEN** a POST request is made to /api/rag/toggle with {"enabled": true/false}
- **THEN** the system SHALL update the RAG state
- **AND** return the new state in the response
- **AND** return 200 status on success

#### Scenario: Upload knowledge base endpoint
- **WHEN** a POST request is made to /api/rag/upload with a file
- **THEN** the system SHALL process and store the file
- **AND** return file metadata (name, size, type)
- **AND** return 201 status on successful upload
- **AND** return 400 status on validation failure

#### Scenario: Get RAG status endpoint
- **WHEN** a GET request is made to /api/rag/status
- **THEN** the system SHALL return JSON with:
  - enabled: boolean
  - fileCount: number
  - fileNames: array of strings

### Requirement: Error Handling and Validation

The system SHALL handle RAG-related errors appropriately.

#### Scenario: RAG service unavailable
- **WHEN** the RAG service is unreachable
- **THEN** the system SHALL log the error
- **AND** return a chat response indicating RAG is temporarily unavailable
- **AND** continue with standard LLM response

#### Scenario: Invalid query parameters
- **WHEN** the RAG request contains invalid parameters
- **THEN** the system SHALL validate parameters before sending
- **AND** return an appropriate error message
- **AND** not crash the chat session

### Requirement: Knowledge Base Content Types

The system SHALL support various physics knowledge base content types.

#### Scenario: Textbook content
- **WHEN** a user uploads a physics textbook file
- **THEN** the system SHALL extract and index the content
- **AND** make it searchable for RAG retrieval

#### Scenario: Exercise problems
- **WHEN** a user uploads a file containing physics exercises
- **THEN** the system SHALL index problem statements and solutions
- **AND** retrieve relevant examples during Q&A

#### Scenario: Experiment descriptions
- **WHEN** a user uploads experiment descriptions
- **THEN** the system SHALL index experimental procedures and observations
- **AND** reference them when relevant to user questions
