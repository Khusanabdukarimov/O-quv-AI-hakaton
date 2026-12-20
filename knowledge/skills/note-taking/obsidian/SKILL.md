---
name: obsidian
description: Read, search, create, and edit notes in the Obsidian vault.
version: 1.0.0
author: Teknium (teknium1), Hermes Agent
license: MIT
platforms: [linux, macos, windows]
metadata:
  hermes:
    tags: [Obsidian, Notes, Markdown, Vault]
    related_skills: []
---

# Obsidian Vault

Use this skill for filesystem-first Obsidian vault work: reading notes, listing notes, searching note files, creating notes, appending content, and adding wikilinks.

## Vault path

Use a known or resolved vault path before calling file tools.

The documented vault-path convention is the `OBSIDIAN_VAULT_PATH` environment variable, for example from `${HERMES_HOME:-~/.hermes}/.env`. If it is unset, use `~/Documents/Obsidian Vault`.

File tools do not expand shell variables. Do not pass paths containing `$OBSIDIAN_VAULT_PATH` to `read_file`, `write_file`, `patch`, or `search_files`; resolve the vault path first and pass a concrete absolute path. Vault paths may contain spaces, which is another reason to prefer file tools over shell commands.

If the vault path is unknown, `terminal` is acceptable for resolving `OBSIDIAN_VAULT_PATH` or checking whether the fallback path exists. Once the path is known, switch back to file tools.

If neither the env var nor the fallback exists, the vault is wherever a `.obsidian` folder lives: run `search_files` with `target: "files"`, `pattern: "*.obsidian*"` under `~/Documents` (a broad search from `~` skips protected folders like Documents). For this user the vault is `~/Documents/Obsidian`.

## Read the vault's own conventions first

Before creating a note, read the vault's `README.md` and the target folder's `INDEX.md`; vaults set their own rules. In this user's vault:

- Top-level folders: `Darslar/` (lesson plans, topic notes, study/news digests), `Kundalik/` (daily notes), `Shablonlar/` (templates), `Ilovalar/` (attachments).
- Notes are in Uzbek, named `YYYY-MM-DD Title.md`, with frontmatter (`title`, `date`, `tags`).
- Links are standard markdown with URL-encoded paths (`[Title](Some%20Note.md)`), not `[[wikilinks]]`.
- Every new note must be added as a bullet to its folder's `INDEX.md` (use `patch` anchored on the last bullet), and end with an `Up:`/`Related:` link.
- Before telling the user a topic is missing, search both filenames and contents (`search_files` content mode, case-insensitive term) so the "not found" answer is backed by evidence.

## Read a note

Use `read_file` with the resolved absolute path to the note. Prefer this over `cat` because it provides line numbers and pagination.

## List notes

Use `search_files` with `target: "files"` and the resolved vault path. Prefer this over `find` or `ls`.

- To list all markdown notes, use `pattern: "*.md"` under the vault path.
- To list a subfolder, search under that subfolder's absolute path.

## Search

Use `search_files` for both filename and content searches. Prefer this over `grep`, `find`, or `ls`.

- For filenames, use `search_files` with `target: "files"` and a filename `pattern`.
- For note contents, use `search_files` with `target: "content"`, the content regex as `pattern`, and `file_glob: "*.md"` when you want to restrict matches to markdown notes.

## Create a note

Use `write_file` with the resolved absolute path and the full markdown content. Prefer this over shell heredocs or `echo` because it avoids shell quoting issues and returns structured results.

## Append to a note

Prefer a native file-tool workflow when it is not awkward:

- Read the target note with `read_file`.
- Use `patch` for an anchored append when there is stable context, such as adding a section after an existing heading or appending before a known trailing block.
- Use `write_file` when rewriting the whole note is clearer than constructing a fragile patch.

For an anchored append with `patch`, replace the anchor with the anchor plus the new content.

For a simple append with no stable context, `terminal` is acceptable if it is the clearest safe option.

## Targeted edits

Use `patch` for focused note changes when the current content gives you stable context. Prefer this over shell text rewriting.

## Wikilinks

Obsidian natively supports `[[Note Name]]`, but check the vault's README first: if it prescribes markdown links (as this user's vault does), use those so links render consistently.
