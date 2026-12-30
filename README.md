# Waymark prototype

An AI agent inside the dashboard of a fictional payment gateway, for small online brands. A self-initiated product design case study.

Waymark, Ochre Lane and all the data are made up. The agent's answers are scripted; there is no live model.

## Run it

```
node serve.mjs
```

| Address | What it shows |
| --- | --- |
| http://localhost:3031 | The prototype, with a menu to jump to later stages |
| http://localhost:3031/?test | What testers see |
| http://localhost:3031/?panel=folded | Variant: finished steps in the side panel fold into one line |

Plain HTML, CSS and JavaScript, no build step. The `v1-…` to `v16-…` folders are earlier versions, each saved just before the change it is named after.
