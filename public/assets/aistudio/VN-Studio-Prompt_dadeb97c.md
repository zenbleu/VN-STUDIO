I want to create a Visual Novel Builder, an application that helps someone transform a simple idea into a complete, organized, branching Visual Novel project without having to write lengthy documents or touch code.

And I want to establish one important design principle before we start\:

> **The user should focus on creating the story, not figuring out how to document, organize, or program it.**

The application should guide the user through the entire creative process, from a random story premise to a fully structured Visual Novel script that can eventually be exported into JSON for use in a Visual Novel engine.

You don't need coding knowledge to use the application. We will use Google AI Studio to build it, and I'll help you prepare the prompts, define its features, and evaluate the generated versions.

# 1\. My application concept

# VN STUDIO (app title)

Visual Novel Story Development Studio

**Core purpose**

A no-code workspace where users can\:

- Develop story concepts and premises.
- Organize stories into structured information.
- Build interconnected story outlines.
- Create and manage characters, relationships, and locations.
- Write Visual Novel scripts using structured dialogue blocks.
- Design choices, branches, conditions, and endings.
- Export the completed project into structured JSON.

I recommend that we build this as a modular application rather than one enormous editor.

That way, someone who only has a story idea can start with the premise, while someone who already has a complete outline can jump directly into script development.

---

# 2\. Application structure and essential modules

I would organize the application into nine main modules.

## 1\. Project Dashboard

The starting point for managing Visual Novel projects.

- Create New Project
- Open Existing Project
- Duplicate Project
- Archive Project
- Project Progress
- Recently Edited Projects
- Project Settings
- Autosave and backup status
  
  ---
  
  ## 2\. Story Foundation
  
  This is where the user develops the initial idea without writing a long story bible.

**Project information**

- Story title
- Alternative title
- Genre
- Subgenre
- Themes
- Target audience
- Story format (linear, branching, episodic, etc.)
- Estimated chapters

**Premise breakdown**

Instead of a long paragraph, use individual fields\:

| Field | Purpose |
|--------|--------|
| What happened? | The initial situation or incident |
| Who is involved? | Main characters |
| What do they want? | Their motivations |
| Main conflict | What prevents them from achieving it? |
| Stakes | What happens if they fail? |
| Possible resolution | How the conflict might conclude |

Also include a section for unresolved ideas and questions. Not every story detail needs to be decided immediately.

---

## 3\. Story Architecture

This is one of the most important modules.

Instead of writing a chapter outline in paragraphs, users construct a visual story map.

Each node represents a story event, chapter, scene, choice, or ending.

Example\:

```text
PROLOGUE
    |
CHAPTER 1
    |
CHAPTER 2
    |
IMPORTANT CHOICE
    |
    +------ A: Trust Him
    |           |
    |       CHAPTER 3A
    |           |
    |        ENDING A
    |
    +------ B: Doubt Him
                |
            CHAPTER 3B
                |
             ENDING B
```

Features\:

- Add, edit, delete nodes.
- Connect nodes visually.
- Create branches.
- Merge separate branches.
- Mark important plot events.
- Identify alternative endings.
- Track unreachable or disconnected story paths.

Crucially, users should be able to rearrange the diagram without rewriting everything.

---

## 4\. Story Bible

This should be a collection of small, categorized information records, not one huge document.

Suggested categories\:

- Story rules
- Main plot
- Subplots
- Themes and motifs
- Important events
- Historical timeline
- Secrets and mysteries
- Established facts
- Unresolved questions
- Continuity restrictions

Each record should have a title, description, category, importance, and related characters or events.

For example\:

**Story Fact \#001** (Confirmed)

**Subject\:** The anonymous messaging account

**Fact\:** One of the main characters uses an alias when communicating online.

**Known by\:** Character B

**Unknown by\:** Character A

**Related event\:** Chapter 1, Scene 3

---

## 5\. Character Database

Characters should have individual profiles with organized information.

**Basic information**

- Full name
- Nickname / alias
- Age
- Gender
- Pronouns
- Occupation
- Role in the story
- Appearance
- Personality

**Background**

- Family
- Education
- Residence
- Personal history
- Motivations
- Goals
- Fears
- Secrets

**Knowledge tracking**

- What the character knows
- What the character doesn't know
- What the character believes to be true
- What the character misunderstands
- When and how they discover information

**Relationships**

- Character A → Character B
- Relationship type
- Current status
- Shared history
- Conflicts
- Relationship development

I strongly recommend adding a relationship diagram as well.

---

## 6\. Worldbuilding Database

This manages everything that exists within the story world.

Suggested categories\:

- Locations and places
- Buildings and establishments
- Schools and universities
- Companies and organizations
- Governments and institutions
- Communities
- Historical events
- Cultural practices
- Rules and systems

Each location or organization should have its own profile.

For example, a location can have\:

- Name
- Location type
- Address or geographical position
- Description
- Associated characters
- Related scenes
- Important information
- First appearance
  
  ---
  
  ## 7\. Timeline &amp; Event Tracker
  
  This is a feature I would definitely add.

Track events chronologically, independently of the order in which readers experience them.

Example\:

| Story date | Event |
|--------|--------|
| January 5 | Character A meets Character B |
| January 8 | First major disagreement |
| January 12 | Secret discovered |
| January 15 | Relationship changes |

Include\:

- Chronological order
- Chapter appearance
- Character involvement
- Event consequences
- Past, present, and future events
  
  ---
  
  ## 8\. Visual Novel Script Editor
  
  (Core module)
  
  This is where the actual Visual Novel script is assembled.

I will explain its structure in detail in the next section.

---

## 9\. Project Validation &amp; Export

Before exporting, the application should check the project.

Examples\:

- Missing character references.
- Missing background references.
- Missing sprite references.
- Choices without destinations.
- Branches without continuation.
- Variables that have not been initialized.
- Unreachable scenes.
- Missing ending conditions.
- Inconsistent identifiers.

Export options\:

- Complete Project JSON
- Story Outline JSON
- Character Database JSON
- Worldbuilding JSON
- Visual Novel Script JSON

The application should also support importing previously exported project files.

---

# 3\. Visual Novel Script Editor - the most important module

This is where I want to make some important design decisions.

I don't recommend a traditional screenplay editor. I recommend a **block-based Visual Novel Script Builder**\.

The user should never need to write code such as `show character`, `play music`, or `jump to scene`\. Instead, they select an action, fill in the necessary information, and the application constructs the underlying script.

## A. Script hierarchy

The entire script should follow this hierarchy\:

**PROJECT**

**CHAPTER**

**SCENE**

**SCRIPT BLOCKS**

Dialogue · Narration · Choices · Events · Transitions

For example\:

\- Project: Petal in the Pavement

- Chapter 1: An Unexpected Encounter
  
  - Scene 1: The Coffee Shop
    
    - Background: Coffee Shop - Afternoon
    - Dialogue: Ren
    - Dialogue: Shean
    - Narration
    - Important Event
    - Choice
  - Scene 2: Outside the Coffee Shop
    
    - Background: Street - Afternoon
    - Dialogue
    - Transition

Each chapter can have multiple scenes, and each scene can contain as many script blocks as necessary.

## B. Script block types

I recommend providing a block library that users can add through an **Add Block** button.

Here is my proposed list\:

**1\. Text and dialogue blocks**

(Dialogue) Default block

A character speaks.

CHARACTER

**Ren Flores**

---

DIALOGUE

"I didn't expect to see you here."

(Narration)

Describes actions, atmosphere, or events without a speaking character.

The rain continued falling outside the café as Ren glanced toward the entrance.

(Internal Monologue)

Displays a character's private thoughts.

*Why does he look so familiar?*

(System Message)

Messages presented through the game's interface, such as notifications or chat messages.

---

**2\. Visual and audio blocks**

| Block | Purpose |
|--------|--------|
| Background | Change the scene background |
| Character Sprite | Show a character |
| Sprite Expression | Change facial expression |
| Sprite Position | Change character placement |
| Sprite Movement | Move a character |
| Hide Sprite | Remove a character |
| CG / Illustration | Display special artwork |
| Play BGM | Play background music |
| Stop BGM | Stop background music |
| Play SFX | Play sound effect |
| Voice | Play character voice |
| Screen Effect | Fade, shake, flash, etc. |

---

**3\. Story control blocks**

| Block | Purpose |
|--------|--------|
| Choice | Present player decisions |
| Conditional | Check whether a condition is true |
| Set Variable | Change a variable value |
| Check Variable | Evaluate a variable |
| Jump to Scene | Navigate to another scene |
| Call Scene | Run another scene and return |
| Return | Return from a called scene |
| Wait / Pause | Pause script progression |
| Transition | Change between scenes |
| Ending | Trigger a specific ending |

---

**4\. Special event blocks**

| Block | Purpose |
|--------|--------|
| Important Event | Mark a major plot event |
| Relationship Change | Update character relationship |
| Achievement | Unlock an achievement |
| Unlock CG | Unlock an illustration |
| Unlock Memory | Unlock a story memory |
| Chapter Complete | Mark chapter completion |
| Custom Event | Store a user-defined event |

## C. Dialogue editor layout

This is how I envision individual script blocks being edited\:

**Script Block \#004** (Dialogue)

Character

Ren Flores

Dialogue text

I didn't expect to see you here.

Expression

Neutral

Sprite position

Additional settings

Flag as important event (Optional)

Attach variable condition (Optional)

Add developer notes (Optional)

The actual application should have a more compact editor, with the script displayed as a vertical sequence of blocks and the selected block's settings displayed in an editing panel.

**Important\:** Every block should be editable, duplicable, movable, and deletable. Users should also be able to drag blocks to rearrange their order.

## D. Choices and branching

This needs special attention because choices are not simply dialogue options. They can lead to completely different story paths.

Example\:

**Choice Block \#012**

**Prompt\:** What should Ren do?

(Option A)

**Tell him the truth.**

Destination: Chapter 2, Scene 3

Variable: TRUST +1

(Option B)

**Keep the secret.**

Destination: Chapter 2, Scene 4

Variable: TRUST -1

After both branches

**Continue to Chapter 3, Scene 1**

Each choice option should support\:

- Choice text.
- Destination chapter.
- Destination scene.
- Variable changes.
- Conditions for availability.
- Optional developer notes.
- Branch identification.

It should also support branches that eventually merge back into a shared scene.

## E. Variables and conditions

I recommend a dedicated Variable Manager.

For example\:

| Variable | Type | Initial value |
|--------|--------|--------|
| Ren\_Trust | Number | 0 |
| Shean\_Affection | Number | 0 |
| Secret\_Discovered | Boolean | False |
| Ending\_Choice | Text | None |

The user should be able to select a variable from a dropdown rather than type programming expressions.

Example\:

- IF Ren\_Trust is greater than or equal to 5
  
  - Show additional dialogue.
- ELSE
  
  - Continue with normal dialogue.

The application should provide a visual condition builder\:

**Condition Builder**

VARIABLE

Ren\_Trust

OPERATOR

Greater than or equal to

VALUE

5

(Condition: TRUE)

This is especially important for romance routes, relationship development, secret discoveries, and multiple endings.

---

# 4\. Additional features I strongly recommend

There are some features that aren't immediately obvious but will make this application much more useful for long-running stories.

| Feature | Why it matters |
|--------|--------|
| Story Knowledge Tracker | Tracks what each character knows and when they discover it. |
| Continuity Checker | Identifies contradictions between scenes and established facts. |
| Character Appearance Tracker | Tracks when characters appear in chapters and scenes. |
| Relationship Tracker | Tracks changing relationships throughout the story. |
| Story Progress Tracker | Shows which chapters and scenes are completed. |
| Unresolved Plot Tracker | Keeps track of mysteries, unanswered questions, and unfinished subplots. |
| Asset Manager | Organizes backgrounds, sprites, CGs, BGM, and SFX. |
| Developer Notes | Stores private instructions that won't appear in the final game. |
| Script Preview | Simulates how dialogue and choices will appear to players. |
| Branch Testing | Lets users inspect individual story routes and endings. |

## A particularly important addition: Story Knowledge Tracker

I consider this one essential.

Imagine a story with two characters\:

- Character A doesn't know Character B's real identity.
- Character B knows Character A's identity.
- Character C knows both identities.

The application should track this information independently.

When a reveal happens in Chapter 5, Scene 2, the application should update the relevant knowledge records.

This prevents a common storytelling problem: characters suddenly knowing things they were never supposed to know.

---

# 5\. How the application should handle information

I recommend three different information statuses throughout the application.

(Confirmed) Information that has been established and should be treated as canon.

---

(Proposed) An idea that the user is considering but hasn't officially approved.

---

(Unresolved) Information that still needs to be developed or decided.

For example, if someone is brainstorming a BL story, they might have\:

- Confirmed: The protagonists are university students.
- Proposed: One protagonist has a secret online identity.
- Unresolved: Whether the identity is discovered before or after the midpoint.

This means the application doesn't force users to finalize everything before they can begin writing.

It also means the application can distinguish between established canon and brainstorming ideas.

---

# 6\. JSON export architecture

One important technical decision: **JSON should be the application's output format, not something the user has to write manually.**

The application should store the project in a structured format and automatically generate the JSON.

I recommend separating the exported project into these major sections\:

```text
Visual Novel Project
│
├── project_metadata
│
├── story_foundation
│   ├── premise
│   ├── genres
│   └── themes
│
├── story_architecture
│   ├── chapters
│   ├── scenes
│   └── branches
│
├── story_bible
│
├── characters
│   ├── profiles
│   ├── relationships
│   └── knowledge_records
│
├── worldbuilding
│   ├── locations
│   ├── organizations
│   └── institutions
│
├── timeline
│
├── variables
│
├── assets
│   ├── backgrounds
│   ├── sprites
│   ├── cg
│   └── audio
│
└── script
    ├── dialogue
    ├── narration
    ├── choices
    ├── conditions
    └── transitions
```

Each item should have a unique ID, so that references remain valid even if the user renames a character or moves a scene.

**One technical consideration\:** JSON generated by our application won't automatically be compatible with every Visual Novel engine. We should first create our own clearly documented JSON format, then potentially add export adapters for engines such as Ren'Py or other platforms later.

That way, we won't restrict the application to one engine from the beginning.

---

# 7\. Recommended application interface

Since i'll be using Google AI Studio on PC, I recommend a desktop-first application.

My preferred layout\:


**Left sidebar - Project navigation**

- Dashboard
- Story Foundation
- Story Architecture
- Story Bible
- Characters
- Worldbuilding
- Timeline
- Script Editor
- Variables
- Assets
- Export

**Center workspace - Main editor**

Displays the selected module. For example, the chapter list, story flowchart, character profiles, or dialogue blocks.

**Right panel - Properties and information**

Displays the selected item's settings, metadata, relationships, notes, and other editable properties.

This three-panel structure is particularly useful because users can work without constantly switching between different pages.

## Important development requirements

I want us to include these requirements from the beginning\:

1. **No coding required from the user.** All story creation and script editing must happen through graphical controls.
2. **Offline-first.** Projects should be stored locally, preferably using IndexedDB, so the application doesn't require an internet connection for ordinary editing.
3. **Autosave.** Changes should automatically persist.
4. **Multiple projects.** Users should be able to manage several Visual Novel projects independently.
5. **Data integrity.** Renaming or moving characters, scenes, and chapters must not break their references.
6. **Import and export.** Projects should be portable through JSON files.
7. **No fake functionality.** Every visible button and control must perform its intended action.
8. **Desktop-first.** Prioritize a comfortable PC editing experience.
9. **Modular architecture.** Adding new script blocks or story modules should not require rebuilding the entire application.
10. **No unnecessary AI dependency.** Basic story creation, editing, and exporting should work without calling an AI service.

---

# 8\. Before we start: Let's establish our final design decisions

Finalized decisions:

**1\. Application name**

Visual Novel Studio or VN Studio, for short

---

**2\. How should the script editor work?**

Block-based editor - individual dialogue, narration, and event blocks.

Document editor - a continuous writing area with formatting tools.

Hybrid editor - block-based script construction with an optional continuous preview.

My recommendation: Hybrid editor.

---

**3\. How should the story structure work?**

Flexible - users can create chapters, scenes, and branches freely.

Fixed - all projects follow a predefined hierarchy.

Both - offer predefined templates and customizable structures.

My recommendation: Both.

---

**4\. Preferred visual theme**

Dark - modern creative software aesthetic

---

**5\. Preferred app color theme**

Soft pink with premium lines aesthetic for navigation tabs and more.

---