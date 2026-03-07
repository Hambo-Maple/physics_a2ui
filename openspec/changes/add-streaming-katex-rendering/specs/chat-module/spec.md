## ADDED Requirements

### Requirement: Streaming Chat Response
The system SHALL provide Server-Sent Events (SSE) streaming endpoint for real-time LLM response delivery, allowing users to see generated text progressively without waiting for complete response.

#### Scenario: Successful streaming response
- **WHEN** user sends a message via `POST /api/chat/message/stream`
- **THEN** system establishes SSE connection and streams LLM chunks within 100ms of generation
- **AND** each chunk is sent as a `data:` event with JSON format
- **AND** connection sends keep-alive `:ping` events every 15 seconds
- **AND** connection sends `data: [DONE]` event when generation completes

#### Scenario: Streaming with incomplete LaTeX formula
- **WHEN** LLM outputs `$\int_0^x f(t)dt` and stream is at `$\int_0`
- **THEN** frontend displays the incomplete formula as raw code with warning styling
- **AND** frontend continues buffering subsequent characters
- **AND** when closing `$` is detected, frontend renders complete formula with KaTeX

#### Scenario: User stops generation mid-stream
- **WHEN** user clicks "Stop Generating" button during streaming
- **THEN** frontend closes EventSource connection using AbortController
- **AND** backend stops LLM generation
- **AND** current buffered content is preserved as final message state

#### Scenario: Network disconnection during stream
- **WHEN** SSE connection is interrupted by network issue
- **THEN** frontend displays error message with retry option
- **AND** EventSource automatic reconnection is disabled (manual retry only)

### Requirement: KaTeX Formula Rendering
The system SHALL use KaTeX library for rendering LaTeX formulas in chat messages, replacing MathJax for improved performance and streaming compatibility.

#### Scenario: Inline formula rendering
- **WHEN** chat message contains `$F = ma$` inline formula
- **THEN** formula is rendered with KaTeX inline mode
- **AND** rendered formula respects a2ui theme colors
- **AND** formula has proper vertical alignment with surrounding text

#### Scenario: Block formula rendering
- **WHEN** chat message contains `$$\int_0^\infty e^{-x^2}dx = \frac{\sqrt{\pi}}{2}$$` block formula
- **THEN** formula is rendered with KaTeX display mode
- **AND** formula is centered using `.a2-dsp-flexhor` with `justify-center`
- **AND** formula has appropriate vertical spacing from surrounding content

#### Scenario: Complex formula types
- **WHEN** message contains matrices `\begin{matrix}...`, integrals `\int`, sums `\sum`, or greek letters
- **THEN** KaTeX renders all supported LaTeX constructs correctly
- **AND** fallback to source code display if KaTeX parsing fails

#### Scenario: Formula buffer overflow protection
- **WHEN** formula exceeds 1000 characters without closing delimiter
- **THEN** system treats it as incomplete and displays as code block
- **AND** warning message indicates formula may be too long

### Requirement: Formula Fragment Buffer
The system SHALL implement a buffer mechanism to detect and handle incomplete LaTeX formulas during streaming, preventing rendering errors.

#### Scenario: Detect unclosed inline formula
- **WHEN** buffer contains `公式为 $E = mc` (unclosed `$`)
- **THEN** system detects odd number of `$` delimiters (excluding `$$`)
- **AND** sets `pendingFormula` flag to true
- **AND** displays content in code-style warning container

#### Scenario: Detect unclosed block formula
- **WHEN** buffer contains `$$\begin{bmatrix}1 & 2\\` (unclosed `$$`)
- **THEN** system detects odd number of `$$` delimiters
- **AND** sets `pendingFormula` flag to true with type 'block'
- **AND** displays content in code-style warning container

#### Scenario: Formula completion detection
- **WHEN** buffer receives closing `$` or `$$` delimiter
- **THEN** system re-evaluates formula completeness
- **AND** clears `pendingFormula` flag if all formulas are closed
- **AND** triggers re-render with KaTeX

#### Scenario: Escaped dollar sign handling
- **WHEN** buffer contains `价格 \$5.00` with escaped dollar
- **THEN** system ignores `\$` when counting delimiters
- **AND** does not trigger pending formula state

## MODIFIED Requirements

### Requirement: Chat Message Display
Chat messages SHALL be rendered using a2ui Card component with proper spacing and formula support, replacing previous custom message styling.

#### Scenario: User message display
- **WHEN** displaying user message
- **THEN** use a2ui Card with `.a2-bg-primary` and `.a2-text-primary-foreground`
- **AND** align to right side of chat container
- **AND** display avatar using a2ui Icon component

#### Scenario: Assistant message display with formulas
- **WHEN** displaying assistant message containing LaTeX
- **THEN** use a2ui Card with default styling
- **AND** align to left side of chat container
- **AND** render content using react-markdown with rehype-katex plugin
- **AND** apply `.a2-dsp-flexvert` for multi-line content layout

#### Scenario: Streaming message display
- **WHEN** message is in streaming state
- **THEN** display animated cursor indicator at end of content
- **AND** show "Stop Generating" button with a2ui Button component
- **AND** maintain scroll position at bottom of chat container
