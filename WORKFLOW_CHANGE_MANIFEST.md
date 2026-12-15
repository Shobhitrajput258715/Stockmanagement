# Operations → Logistics workflow release

The stock workflow was added in the supplied ERP project. See `CHANGE_MANIFEST.md` for a summary, `README.md` for installation, and `WORKFLOW_API_GUIDE.md` for API paths and payloads.

Workflow path: Operations stock entry → send to Logistics → accept or reject → tracking → delivery → completion.

The legacy Sales, Management and order workflow routes are not active. Their existing source files remain in the supplied archive, while the current Operations and Logistics workspaces expose only the stock handover process. Other unrelated ERP modules remain unchanged.
