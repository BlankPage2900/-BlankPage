"""Only offline examples. No connector, progress database, account or story content."""
from dataclasses import dataclass, replace
from pathlib import Path
import sys
import unittest

sys.path.insert(0,str(Path(__file__).resolve().parent))
from check_release import Evidence, audit, check


@dataclass(frozen=True)
class Binding:
    user: str
    account: str
    root: str
    nonce: str
    revoked: bool = False


def authorized(binding, *, user, account, nonce, parent, shared=False, shortcut=False):
    return (not binding.revoked and not shared and not shortcut and
            all((user, account, nonce, parent)) and
            (user,account,nonce,parent) == (binding.user,binding.account,binding.nonce,binding.root))


@dataclass(frozen=True)
class Progress:
    active: bool = False
    generation: int = 0
    events: frozenset = frozenset()

    def transition(self, action):
        if action == "join" and not self.active:
            return replace(self,active=True,generation=self.generation+1)
        if action == "freeze" and self.active:
            return replace(self,active=False,generation=self.generation+1)
        if action == "reset":
            return Progress(generation=self.generation+1)
        raise ValueError("Unsupported transition")

    def receive(self, epoch, event):
        if not self.active or epoch != self.generation:
            return self
        return replace(self,events=self.events | {event})


def story(progress, translations, language, threshold):
    if (progress.active and len(progress.events) >= threshold and language in ("zh","en")
            and all(translations.get(lang) for lang in ("zh","en"))):
        return translations[language]
    return None


class Scenarios(unittest.TestCase):
    def test_binding(self):
        b = Binding("alice","account","root","one-time")
        request = dict(user=b.user,account=b.account,nonce=b.nonce,parent=b.root)
        self.assertTrue(authorized(b,**request))
        for key in request:
            self.assertFalse(authorized(b,**(request | {key:"other"})))
        self.assertFalse(authorized(b,**request,shared=True))
        self.assertFalse(authorized(b,**request,shortcut=True))
        self.assertFalse(authorized(replace(b,revoked=True),**request))

    def test_v1_two_users_two_roles(self):
        subjects = {(u,r):Progress() for u in ("a","b") for r in ("Frank","Miru")}
        target = ("a","Frank")
        off = subjects[target]
        self.assertEqual(off.receive(0,"ignored"),off)
        joined = off.transition("join")
        played = joined.receive(joined.generation,"e1")
        self.assertEqual(played.receive(joined.generation,"e1"),played)
        frozen = played.transition("freeze")
        self.assertEqual(frozen.receive(played.generation,"late"),frozen)
        resumed = frozen.transition("join")
        self.assertEqual(resumed.events,played.events)
        reset = resumed.transition("reset")
        self.assertFalse(reset.active)
        clean = reset.transition("join")
        subjects[target] = clean.receive(resumed.generation,"e1")
        self.assertFalse(any(v.events for v in subjects.values()))
        self.assertTrue(all(not v.active for k,v in subjects.items() if k != target))

    def test_bilingual_unlock(self):
        p = Progress().transition("join")
        texts = {"zh":"测试","en":"Test"}
        self.assertIsNone(story(p,texts,"zh",1))
        p = p.receive(p.generation,"event")
        for lang in texts:
            self.assertEqual(story(p,texts,lang,1),texts[lang])
        self.assertIsNone(story(p,{"en":"Test"},"en",1))
        self.assertIsNone(story(p.transition("freeze"),texts,"zh",1))

    def test_release(self):
        self.assertEqual(audit(),22)
        e = Evidence("BP-16","a"*64,"test","grant","disable","owner","retest",100)
        def passes(rows, feature="BP-16", revoked=()):
            return check(feature,e.build,rows,now=50,revoked=revoked)
        self.assertTrue(passes([e]))
        self.assertFalse(passes([e],"BP-18"))
        self.assertFalse(passes([e],revoked=["grant"]))
        self.assertFalse(passes([e,e]))
        for change in (dict(build="b"*64),dict(expires=50),dict(authorization=""),
                       dict(rollback_test=""),dict(rollback_owner=""),dict(acceptance="")):
            self.assertFalse(passes([replace(e,**change)]))


if __name__ == "__main__":
    unittest.main(verbosity=2)
