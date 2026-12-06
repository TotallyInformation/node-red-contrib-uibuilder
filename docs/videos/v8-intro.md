---
title: Introduction to UIBUILDER v8.0.0 for Node-RED
description: |
  
author: Julian Knight (Totally Information)
created: 2026-12-04 13:11:42
updated: 2026-12-04 13:11:42
---

## Video setup

* Open OBS.
* Open a clean vivaldi browser profile - open a clean Node-RED instance.
* Have vscodium open to the uibuilder root folder.
* Open this document separately.
* Hide windows taskbar and put into do not disturb.

## Overview

## Getting started

* Add a uibuilder node, change the url, deploy.
* Open the page from the Editor panel, switch back to editor, drag page to split screen.
* Change the site title/description and deploy. RELOAD THE PAGE.
* Add an inject. Set the topic to "more", payload to some text. Deploy and inject.
* Add a msg.attributes with `{"style": "background-color: magenta;"}`, deploy and inject.

## HTML

* Open the Editor panel, go to the files tab.
* Show the various structural elements.
* Set the auto-reload flag.
* Show the location on the fs using VSCodium.
* In the Editor, change the template to `grid`. RELOAD THE PAGE.
* Review the HTML changes in VSC.

## Editting the HTML

* Make changes to the example cards using VSC (text, h2). Note how save automatically updates the page.
* Add a new card.
* Note about using ID's.

## Dynamic cards

* Add `uib-topic` to a cards `<p>`.
* Send html.
* Change the card to have `output="plain"`, resend.
* Change to have `default="waiting..."`, reload the page.
* Send an array.
* Change the `output="list"`, resend.
* Change the `output="table"`, send tabular array.
* Change to tabular object.
* Change the `output="json"`, resend.
* Change `default="{pageData}`, reload the page.

## No-code

* Add a uib-element node using the list setting.
* Connect to the uibuilder input.
* Add an inject with an array of text.
* Deploy and inject. Inject again. Note multiple lists. Reload the page.
* Re-open the node and change the ID. Re-deploy & inject.
* Note that the list is not inside an article. RELOAD THE PAGE.
* Change the element parent to article. Deploy, re-inject. Note that the list goes into the 1st article.
* Reload the page. Change the parent to `article:nth-child(3)`. Note that the list is now in the 2nd article.
* Note that CSS Selectors are sometimes not totally intuitive. Open the dev tools and show the elements tab.
* In VSC, add `id="a1"` to an article, change the parent to `#a1`. Reload page and re-inject.

## No-code cascade

* Add a uib-tag, article/myarticle with separate inject. Deploy, reload page, inject tag.
* Change the element node to point to `#myarticle`. Deploy, inject.
* Combine the 2 flows into 1, now need to move the inject to a change. (for v7, maybe fixed for v8?)

## Make no-code output permanent

* Add uib-html and uib-save nodes.
* Remind people that uib-html needs a merge or a complete page input. With no template and low-code or HTML snippet input, output is wrapped in html5 tags.
* Reminder that there is a command that will return the full HTML of a page.
* Ensure that uib-html ticks the merge flag and the correct uib node selected.
* Ensure that the uib-save node has the correct file location.
* Redirect no-code flow to html/save.
* Show resulting updated HTML in VSC.
* Remind that this can be used to output pages from 

