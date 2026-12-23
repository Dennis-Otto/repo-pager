# Issues, Pull Requests und Diskussionen

<!-- Lists inside lists take four spaces here: the website shows fewer as one flat list. -->
<!-- markdownlint-configure-file { "MD007": { "indent": 4 } } -->

[← So arbeitet er](how-it-works.de.md)

Was andere in deinen Repositorys schreiben, von der ersten Nachricht bis zu deiner Antwort.

**Auf dieser Seite:** [Eine Diskussion](#eine-diskussion) · [Ein Kommentar zu einem Issue oder Pull Request](#ein-kommentar-zu-einem-issue-oder-pull-request) · [Neue Commits, wieder offen und bereit zum Review](#neue-commits-wieder-offen-und-bereit-zum-review)

## Eine Diskussion

Eine neue Diskussion, oder ein Kommentar zu einer, von jemand anderem als dem Maintainer oder einem Bot ist ebenfalls ein Beitrag, mit einem eigenen Thema, etwa *💬 demo#31 How do I start?*.

Der Pager bittet das Steuer-Repository sofort um ihren Entwurf, denn ihre Knöpfe senden, bearbeiten oder ignorieren diesen Entwurf, wie [Entscheidung 0006](decisions/0006-a-discussion-gets-its-draft-at-once-and-the-reply-of-the-app.md) erklärt: Die Nachricht zeigt die Diskussion, oder den Kommentar mit seinem Autor, und *✍️ Das Steuer-Repository entwirft eine Antwort …*, und der Entwurf folgt mit ✅ **Senden**, ✏️ **Bearbeiten** und ✖ **Ignorieren**.

✅ Senden postet genau diesen Entwurf mit `addDiscussionComment` der GraphQL-API von GitHub, mit einem Token der App für `discussions: write` dieses einen Repositorys, also erscheint die Antwort als die der App: an der Diskussion selbst, oder im Thread des Kommentars, auf den sie antwortet, was bei einer Antwort auf eine Antwort der Thread ihres Elternkommentars ist, denn GitHub schachtelt nur eine Ebene.

Ein Entwurf, der nicht angefragt werden konnte, etwa weil die App nicht auf dem Steuer-Repository installiert ist, lässt die Nachricht mit ✍️ **Antwort entwerfen** und einer Notiz, die sagt, warum.

Eine Diskussion ist eine Sache, mit ihrer Nummer als Schlüssel, die GitHub mit denen der Issues und Pull Requests zusammen zählt. Ein neuer Kommentar von jemand anderem wird zur Nachricht, auf die die Antwort antwortet, mit einem neuen Entwurf: Solange die Sache offen ist, ersetzt eine neue Nachricht die alte, binnen zehn Minuten nach der letzten leise, und sobald ihre Antwort gesendet ist, öffnet die Sache wieder in ihrem Thema, in dem die alte Nachricht als Verlauf bleibt.

Eine Diskussion, die der Maintainer ignoriert hat, bleibt ignoriert, bis ↩️ Zurückholen sie wieder öffnet oder ihr Eintrag 30 Tage später verfällt. Keine Sache kommt von einer Diskussion des Maintainers, samt ihren Kommentaren, denn GitHub benachrichtigt ihren Autor selbst über jeden Kommentar, und von den eigenen Antworten der App, die als Kommentare eines Bots zurückkommen.

Eine Diskussion, um die sich GitHub schon gekümmert hat, braucht keine Antwort des Pagers, so wie Bilder keine mehr brauchen, sobald ihr Pull Request geschlossen ist: Wenn der Maintainer auf GitHub selbst antwortet, auf die Diskussion oder in einem ihrer Threads, wenn eine Antwort markiert wird, oder wenn die Diskussion geschlossen, gelöscht oder in ein anderes Repository verschoben wird, ist ihre offene Sache erledigt.

Ihre Knöpfe gehen, ihr Thema bekommt ✅, und ihre Nachricht sagt, warum, etwa *💬 Du hast auf GitHub geantwortet, also sendet der Pager nichts.*, an Ort und Stelle bearbeitet, was niemanden benachrichtigt. Ein Job, der noch für sie entwirft, findet die Sache erledigt, und sein Entwurf wird nicht gezeigt. Ein neuer Kommentar von jemand anderem öffnet sie danach wieder, wie nach einer gesendeten Antwort.

**Ein Kommentar wartet, was immer aus der Frage wird** ([Entscheidung 0359](decisions/0359-a-comment-waits-whatever-becomes-of-its-question.md)):

- **Jemand anderes markiert eine Antwort, während ein Kommentar wartet,** oft mit dem Dank dafür eine Sekunde zuvor: Die Sache bleibt offen, mit *✅ Auf GitHub wurde eine Antwort markiert.* und ❤️ Reagieren. Erledigt ist sie, wenn der Maintainer die Antwort selbst markiert oder dieser Kommentar die Antwort ist.
- **Ein Kommentar unter einer Frage, die ihre Antwort hat,** kommt wie jeder andere, denn er kann etwas Weiteres fragen. Ebenso gut kann er sich nur bedanken, also wird kein Entwurf angefragt, bevor du ✍️ Antwort entwerfen drückst.

Ein Entwurf, den der Maintainer mit ✏️ Bearbeiten geschrieben hat, bleibt seiner ([Entscheidung 0009](decisions/0009-a-discussion-that-github-dealt-with-is-done-and-an-own-draft-stays.md)). Ein Job, der noch entwarf, als sein Text kam, etwa einer für einen neueren Kommentar, ersetzt ihn nicht mehr: Sein Entwurf kommt als Nachricht zum Lesen ohne Knöpfe in das Thema der Sache, und ✅ Senden postet weiter seinen Text. Auch ein neuer Kommentar von jemand anderem behält ihn: Die neue Nachricht zeigt den Kommentar mit seinem Text als Entwurf, eine Notiz sagt es, und kein Job entwirft einen anderen, sodass er ihn mit ✏️ Bearbeiten für den neuen Kommentar ändert.

Das Steuer-Repository führt die Jobs einer Sache nacheinander aus. Ein Kommentar, der kommt, während der Entwurf zu einem älteren noch geschrieben wird, wartet auf ihn: Der Pager zeigt den neuen Kommentar sofort, verwirft den älteren Entwurf, wenn er kommt, damit keine Antwort auf den älteren Kommentar in den Thread des neueren gehen kann, und fragt dann den Entwurf zum neuesten Kommentar an. ✅ Senden postet an der Diskussion selbst, wenn der Kommentar, auf den die Antwort antwortet, gelöscht ist, wie GitHubs `NOT_FOUND` dafür sagt, damit die freigegebene Antwort nicht verloren geht.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/diagrams/the-reply-to-a-discussion.de.dark.svg">
  <img src="images/diagrams/the-reply-to-a-discussion.de.svg" alt="Die Antwort auf eine Diskussion: Jemand anderes als der Maintainer oder ein Bot eröffnet eine Diskussion oder kommentiert eine. Eine Diskussion des Maintainers endet hier. Sonst zeigt der Pager sie in ihrem Thema und bittet das Steuer-Repository sofort um einen Entwurf, den Claude in der Stimme des Maintainers schreibt. Der Entwurf kommt mit Senden, Bearbeiten und Ignorieren, und bei einem Kommentar mit einem Herz. Senden postet genau diesen Entwurf als App des Pagers, im Thread des Kommentars, auf den er antwortet, oder an der Diskussion selbst. Ein neuer Kommentar von jemand anderem wird zur Nachricht, auf die geantwortet wird, mit einem neuen Entwurf im selben Thema, während ein Text, den der Maintainer selbst geschrieben hat, der Entwurf bleibt. Wenn der Maintainer auf GitHub selbst antwortet oder eine Antwort markiert, oder die Diskussion geschlossen wird, ist die Sache erledigt: Ihre Knöpfe gehen, und ihr Thema bekommt einen Haken. Eine Antwort, die jemand anderes markiert, lässt einen wartenden Kommentar offen.">
</picture>

## Ein Kommentar zu einem Issue oder Pull Request

Ein Kommentar von jemand anderem als dem Maintainer oder einem Bot zu einem Issue oder Pull Request von jemand anderem, ein Review eines solchen Pull Requests und ein Kommentar in seinem Code, etwa eine Antwort im Thread eines Reviews, der übliche Ort einer Antwort darauf, ist die neueste Nachricht seines Beitrags, auf die die Antwort antwortet, damit eine Antwort auf die Frage des Maintainers den Chat erreicht, wie ein neuer Kommentar zu einer Diskussion ([Entscheidung 0011](decisions/0011-a-comment-on-an-issue-or-a-pull-request-edits-its-thing-and-notifies-once.md)). Ein Issue oder Pull Request des Maintainers oder eines Bots macht keine Sache, samt seinen Kommentaren, denn GitHub benachrichtigt seinen Autor selbst über jeden Kommentar, und ein Kommentar eines Bots, etwa einer des Issue-Assistenten, bedeutet nichts.

- **Eine offene Sache** behält ihre Nachricht: Sie nennt den Kommentar und seinen Autor, etwa *💬 Neuer Kommentar zu einem Issue in demo von hubot*, mit dem Link zum Kommentar, an Ort und Stelle bearbeitet, was niemanden benachrichtigt.
    - Darum tut es eine Nachricht darunter in ihrem Thema, *💬 hubot hat kommentiert: #12 It breaks*, die auf ihre Nachricht antwortet, im Thema wie in einem Chat ohne Themen, und ⬇️ **Zeigen** hat, das die Nachricht der Sache mit ✍️ Antwort entwerfen ans Ende des Themas zurückbringt.
    - Eine Nachricht, die neu ging, etwa weil der Maintainer ihr Thema gelöscht hat, nennt den Kommentar und benachrichtigt selbst, ohne eine zweite darunter. Die Kommentare, die innerhalb von zehn Minuten folgen, bearbeiten nur die Nachricht, sodass einige schnelle Kommentare einmal benachrichtigen.
    - Ein Entwurf, um den der Maintainer gebeten hat, wird für den Kommentar neu geschrieben: Ein Job, der noch entwirft, verwirft seinen Entwurf, wenn er kommt, und fragt den nächsten an, und ein gezeigter Entwurf geht, und ein neuer wird sofort angefragt.
    - Ein Text, den er mit ✏️ Bearbeiten geschrieben hat, bleibt sein Entwurf, wie in einer Diskussion, mit einer Notiz, dass ein neuer Kommentar kam.
- **Eine Sache, deren Antwort gesendet ist**, oder um die sich GitHub gekümmert hat, öffnet wieder in ihrem Thema mit ✍️ **Antwort entwerfen**, in dem die alte Nachricht als Verlauf bleibt, als neue Nachricht, die benachrichtigt.
- **Eine ignorierte Sache** bleibt ignoriert, bis ↩️ Zurückholen sie wieder öffnet oder ihr Eintrag 30 Tage später verfällt.
- **Eine unbekannte Sache**, von vor dem Pager oder deren Eintrag verfallen ist, kommt als neue.

Derselbe Kommentar zweimal, wie GitHub ein Ereignis erneut zustellt, wenn seine Antwort verloren ging, ändert nichts. Ebenso wenig ändert ein Ende aus der Zeit vor dem neuesten Kommentar oder der neuesten Aktivität, die die Sache zeigt, etwa eine Antwort des Maintainers, deren Ereignis scheiterte und erst wiederkam, als jemand schon darauf geantwortet hatte: Der Pager vergleicht die Zeiten, die GitHub nennt, und diese Antwort wartet weiter.

Ein Kommentar des Maintainers auf GitHub selbst, und das Issue geschlossen, gelöscht, etwa Spam, oder in ein anderes Repository verschoben, oder der Pull Request geschlossen oder gemergt, machen die offene Sache erledigt, wie bei einer Diskussion: Ihre Knöpfe gehen, ihr Thema bekommt ✅, und ihre Nachricht sagt, warum, etwa *💬 Du hast auf GitHub geantwortet, also sendet der Pager nichts.*, *Auf GitHub geschlossen.* oder *🔀 Gemergt.*, an Ort und Stelle bearbeitet. Ein Kommentar von jemand anderem, den er nicht beantwortet hat, etwa der Dank, mit dem jemand sein Issue schließt, behält ❤️ Reagieren.

✍️ Antwort entwerfen schickt dann `issueComment` mit der Sache, den Kommentar, auf den die Antwort antwortet. All das braucht das Ereignis *Issue comment* der App, das ihre Berechtigungen *Issues* und *Pull requests* abdecken; ohne es schließt eine Sache trotzdem mit ihrem Issue oder Pull Request.

Ein Review kommt ebenso ([Entscheidung 0026](decisions/0026-a-review-new-commits-and-a-reopen-are-news-of-a-contribution.md)). Seine Nachricht sagt *💬 Neues Review zu einem Pull Request in demo von hubot*, und seine Benachrichtigung *💬 hubot hat ein Review geschrieben: #14 Fix it*, mit dem Text des Reviews als Zitat; ein Kommentar im Code ist ein *Neuer Kommentar zu einem Pull Request*.

Ein Review, das selbst nichts sagt, wie GitHub eines für jede Antwort im Thread eines Review-Kommentars macht, kommt als dieser Kommentar, während eine Zustimmung oder eine Bitte um Änderungen ohne Worte als solche eine Neuigkeit ist. Ein Review oder ein Kommentar im Code des Maintainers ist seine Antwort auf GitHub, die die Sache erledigt, sodass der übliche Weg eines Reviews, seine Bitte um Änderungen, sie beendet, bis der Beitragende antwortet.

Ein Review und ein Kommentar im Code haben eigene IDs, also vergleicht der Pager jeden mit dem neuesten seiner Art, und der Entwurf nennt ihn als `review` oder `reviewComment` statt `issueComment`. ✅ Senden postet die Antwort auf einen Kommentar im Code in dessen Thread. All das braucht die Ereignisse *Pull request review* und *Pull request review comment* der App, die ihre Berechtigung *Pull requests* abdeckt.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/diagrams/the-comments-of-a-contribution.de.dark.svg">
  <img src="images/diagrams/the-comments-of-a-contribution.de.svg" alt="Die Kommentare eines Beitrags: Jemand anderes als der Maintainer oder ein Bot kommentiert, reviewt, pusht neue Commits, öffnet wieder oder gibt zum Review frei, bei einem Issue oder einem Pull Request von jemand anderem. Eines des Maintainers oder eines Bots, dasselbe Ereignis noch einmal und eine ignorierte Sache enden hier. Eine offene Sache nennt den Kommentar, das Review oder die Neuigkeit in ihrer Nachricht, an Ort und Stelle bearbeitet, und eine Nachricht darunter in ihrem Thema benachrichtigt, einmal für einige schnelle; ein Entwurf, um den der Maintainer gebeten hat, wird für einen Kommentar oder ein Review neu geschrieben, während ein Text, den er selbst geschrieben hat, der Entwurf bleibt. Eine Sache, deren Antwort gesendet ist oder um die sich GitHub gekümmert hat, etwa mit einer Bitte um Änderungen, öffnet wieder in ihrem Thema mit Antwort entwerfen, und ein Issue, das der Pager nie gezeigt hat, kommt als neue Sache. Wenn der Maintainer auf GitHub selbst kommentiert oder reviewt oder das Issue oder der Pull Request geschlossen wird, ist die Sache erledigt: Ihre Knöpfe gehen, und ihr Thema bekommt einen Haken.">
</picture>

## Neue Commits, wieder offen und bereit zum Review

Was ein Beitragender nach der ersten Nachricht ohne ein Wort tut, der nach einem Review gepushte Fix, ein wieder geöffneter Pull Request oder ein wieder geöffnetes Issue, oder ein Entwurf, der zum Review freigegeben wird, ist ebenso eine Neuigkeit seines Beitrags ([Entscheidung 0026](decisions/0026-a-review-new-commits-and-a-reopen-are-news-of-a-contribution.md)). Eine solche Aktivität von jemand anderem als dem Maintainer oder einem Bot, bei einem Pull Request oder Issue von keinem von beiden, wirkt wie ein Kommentar, aber ohne ein Wort zum Zitieren oder Beantworten und ohne Entwurf: Ein gezeigter Entwurf bleibt, damit der Maintainer ihn sendet, bearbeitet oder neu entwerfen lässt.

- **Eine offene Sache** behält ihre Nachricht, an Ort und Stelle bearbeitet mit einer Notiz wie *🔁 Neue Commits von octocat.*, *🔓 Wieder geöffnet von octocat.* oder *👀 Bereit zum Review, sagt octocat.*, und eine Nachricht darunter in ihrem Thema benachrichtigt, etwa *🔁 octocat hat neue Commits gepusht: #14 Fix it*, die auf die Nachricht der Sache antwortet und ⬇️ **Zeigen** hat. Die Kommentare und Aktivitäten von zehn Minuten benachrichtigen zusammen einmal, sodass ein Push direkt nach einer Antwort in einem Review eine Benachrichtigung ist.
- **Eine Sache, deren Antwort gesendet ist**, oder um die sich GitHub gekümmert hat, etwa mit der Bitte des Maintainers um Änderungen, öffnet wieder in ihrem Thema als neue Nachricht, die benachrichtigt, mit der Notiz und dem, worauf ihre Antwort antwortet.
- **Eine ignorierte Sache** bleibt ignoriert, und **eine unbekannte Sache** kommt als neue.

Ein Push des Maintainers oder eines Bots, etwa ein Branch, den ein Bot aktualisiert, und ein erneutes Öffnen durch einen von beiden bedeuten nichts. Der Pager merkt sich die Zeit, zu der GitHub den Pull Request oder das Issue mit jeder Art von Aktivität geändert hat, sodass dieselbe Zustellung von GitHub ein zweites Mal oder die späte eines älteren Ereignisses nichts ändert. Das sind Aktionen der Ereignisse *Pull request* und *Issues*, die die App schon hat.
