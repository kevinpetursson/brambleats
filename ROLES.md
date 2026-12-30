# Brambleats roles

Least privilege: a person gets only the jobs they need. Most cooks stay Members and never see a level name.

## How this works in practice

A Member uses Plan, List, Recipes, and Kitchen.

Staff see extra Preferences links only for jobs they may do:

- Helper with Recipe reviewer: recipe queue only
- Helper with two scopes: those two queues
- Lead: every helper queue, plus assigning helper scopes
- Admin: people, content, and store management
- Owner: site settings and who can be an Admin

Early on, the Owner can do every job. Helper and Lead matter later, when other people review recipes, comments, and store aisles. A new helper starts with one scope.

These rules are enforced in the database and API, not only in the UI.

## Levels

### Member

Can:

- Plan meals, shop, rate recipes, comment, and submit recipes for review
- Manage their own household, pantry, stores, and lists

Cannot:

- See staff queues
- Publish another person’s recipe
- Hide comments, validate stores, or look up another member’s plan

### Helper

Can:

- Work only the helper scopes they were given

Cannot:

- Assign roles or scopes
- Manage members
- Change site settings
- Use a queue they were not given

### Lead

Can:

- Work every helper queue: recipes, comments, stores, and support lookup
- Assign or remove helper scopes
- Handle escalations from helpers

Cannot:

- Assign Lead, Admin, or Owner
- Change site-wide settings
- Manage Admin or Owner accounts

### Admin

Can:

- Manage Members, Helpers, and Leads
- Manage published content and store data
- Work every helper queue

Cannot:

- Assign or remove Admin or Owner
- Change Owner-only site settings such as who may become an Admin

### Owner

Can:

- Do every Admin job
- Assign or remove Admins
- Change site-wide settings
- Keep Owner limited to one or two people

Cannot:

- Skip the same least-privilege habit for other people: helpers still start with one scope

## Helper scopes

All of these sit at Helper level. Several people may share the same scope.

### Recipe reviewer

Can:

- Open the recipe review queue
- Request changes, approve, or reject a submitted recipe

Cannot:

- Hide comments
- Validate store aisles
- Look up another member’s private plan
- Assign roles

### Community moderator

Can:

- Open the comment queue
- Hide or restore comments
- Handle reported comments

Cannot:

- Approve recipes
- Validate store aisles
- Look up another member’s private plan
- Assign roles

### Store steward

Can:

- Open the store queue
- Review store names, locations, and aisle order
- Mark a store layout validated or send it back

Cannot:

- Approve recipes
- Hide comments
- Look up another member’s private plan
- Assign roles

### Support helper

Can:

- Look up a member’s plan or list when that member asks for help

Cannot:

- Publish recipes
- Hide comments
- Validate stores
- Assign roles

A Helper may hold more than one scope. Leads and above do not need scopes, because they already cover the helper queues.
