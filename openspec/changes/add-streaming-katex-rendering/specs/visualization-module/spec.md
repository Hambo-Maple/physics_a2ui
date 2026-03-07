## MODIFIED Requirements

### Requirement: Calculation Step Formula Display
Visualization modules SHALL continue using MathJax for formula rendering (unchanged), with CSS adjustments to prevent conflicts with a2ui spacing utilities.

#### Scenario: Displaying projectile motion formulas
- **WHEN** user views projectile motion visualization
- **THEN** continue using MathJax for rendering `$$x = v_0 \cos\theta \cdot t$$` type formulas
- **AND** formulas have consistent spacing within a2ui Card containers
- **AND** KaTeX is NOT used in visualization modules (MathJax only)

#### Scenario: Displaying electromagnetism vector formulas
- **WHEN** user views electric field or circuit visualization
- **THEN** MathJax renders vector notation `\vec{E}`, `\oint`, etc. correctly
- **AND** formula display is not affected by KaTeX introduction to chat module

#### Scenario: CSS isolation for MathJax
- **WHEN** both MathJax (visualization) and KaTeX (chat) are loaded
- **THEN** MathJax styles are scoped to visualization components only
- **AND** KaTeX styles are scoped to chat components only
- **AND** no CSS conflicts occur between the two libraries
