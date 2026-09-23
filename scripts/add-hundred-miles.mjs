// 100 Miles in a Month, September 2026 — one blog entry, one photo set.
//
// Adds:
//   public.blog_posts   the essay (a DRAFT unless PUBLISH=1: it is not shown
//                       on the site until `published` is flipped)
//   public.photos       a Pictures slideshow of the seven frames from the road
//
// The challenge itself, run by run, lives at 100miles.ericchemwor.com. Its
// entry on the Projects app is static (src/apps/Projects/Projects.jsx).
//
// Photos were converted from the iPhone's Display P3 to sRGB and uploaded to
// this project's `photos` storage bucket under hundred-miles/ (see the
// build-photos.sh in the microsite repo for the conversion).
//
// Service-role key is read from the env — never inline it:
//   SUPABASE_SERVICE_ROLE_KEY=$(supabase projects api-keys --project-ref \
//     cxbfuzqjlqipjyinhzqv -o env 2>/dev/null | grep SERVICE | cut -d'"' -f2) \
//   node scripts/add-hundred-miles.mjs            # blog stays a draft
//   PUBLISH=1 SUPABASE_SERVICE_ROLE_KEY=… node scripts/add-hundred-miles.mjs
//
// Idempotent: each insert is skipped if it is already there. Re-running with
// PUBLISH=1 flips an existing draft to published.
import { createClient } from '@supabase/supabase-js'

const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!KEY) { console.error('Set SUPABASE_SERVICE_ROLE_KEY in the env first.'); process.exit(1) }
const PUBLISH = process.env.PUBLISH === '1'
const sb = createClient('https://cxbfuzqjlqipjyinhzqv.supabase.co', KEY)

const BUCKET = 'https://cxbfuzqjlqipjyinhzqv.supabase.co/storage/v1/object/public/photos/hundred-miles/'
const PHOTOS = [
  'hundred-miles-01-the-bridge-with-contrails.jpg',
  'hundred-miles-02-the-bridge-straight-down-the-middle.jpg',
  'hundred-miles-03-under-the-pines.jpg',
  'hundred-miles-04-looking-up-from-the-trail.jpg',
  'hundred-miles-05-caterpillar-on-the-boardwalk.jpg',
  'hundred-miles-06-the-creek-under-the-bridge.jpg',
  'hundred-miles-07-calmer-water.jpg',
].map(f => BUCKET + f)

const TITLE = '100 Miles in a Month'

// ── 1. Blog ───────────────────────────────────────────────────────────────

const content = `Last month I ran 50 miles without really meaning to. It was just my normal training. At the start of September I screenshotted my stats, sent them to a group of friends, and asked if they thought I could double it.

They said it was possible. They also said it wouldn't be easy, and that it was a little crazy to try. In hindsight, that was a very effective way to guarantee I would do it.

The original plan was reasonable: spread 100 miles across the whole month, with light days at 3 miles and heavy days at 6. That plan survived about two weeks, which is roughly the life expectancy of any reasonable plan I make.

In week two I did the math and realized that if I bumped my light days to 6 and my heavy days to 9, I could finish early. New target: Wednesday the 23rd. Then I looked at the calendar again and saw that if I ran Sunday too, I could finish Tuesday. There was no practical reason to finish a day earlier. There was, however, a bragging reason, and that turned out to be enough.

I had never come close to running this many miles in a month. And the running turned out to be the easy part of September.

---

I got laid off from the company where I'd spent most of my professional career. Not for performance. Just because. One day you have a livelihood, and the next day you have a calendar full of free time you didn't ask for.

It's shocking, and it's terrifying. I have a mortgage, car payments, and insurance, and none of them were informed of my situation. They continued to bill me with the confidence of people who have never been laid off.

Then there's health insurance, which deserves its own paragraph. Losing a job in America doesn't just take your income. It takes your safety net and hands you a very expensive form. Suddenly every normal activity comes with a quiet price tag. Tripping on a curb isn't embarrassing anymore, it's a financial event. A car accident isn't a bad day, it's a potential lifetime payment plan. One wrong step and you're not just injured, you're ruined, and the bill arrives long after the bruise is gone.

And my coping mechanism for all of this was running roughly 25 miles a week on public roads. I'd like to say I didn't notice the irony. I noticed it on every single run, usually around the time a driver rolled through a stop sign without looking.

The money stress still isn't the worst part, though. The worst part is what it does to your head. You start questioning yourself. Was I actually good at my job? Maybe I wasn't. That's a hard spiral to climb out of.

Then comes the job hunt. You apply to a role where your résumé hits every requirement and still get rejected. Or you make it to an interview, go through the humiliation ritual of performing confidence while your nervous system files for bankruptcy, and a week later find out another candidate was a better fit.

Some days were genuinely dark. Not bad-mood dark. Sitting-in-a-shadow-of-self-doubt dark. People say "it gets better," and I believe that's often true. But there are people who waited for it to get better and it never did, and they aren't around to tell their side of it. So on those days my brain would ask the questions I didn't want to answer. What if it doesn't get better? What if my runway runs out? Will I ever work in my field again? Is my generation set up to pay for everyone else's mistakes and never get ahead?

My dad has a saying for when your options look this bleak: it's like staring up a dead dog's ass. It's vulgar, but I have yet to hear a more accurate description of a layoff.

Still, you have to take a step every day. So I built a routine to keep myself sane:

1. Run. 2. Come home and apply to as many jobs as I could. 3. Work on TextMags, my side project that acts as an executive function assistant over text for people with ADHD.

TextMags ended up being a lifeline. Every rejection stung, but I was building something real and useful that I was proud of. When a company told me the other candidate was better, part of me would think: great, is the other candidate also building an SMS product from scratch? Because I have some questions for them.

---

Every run became a kind of meditation. Lace up, hit the road, and for the next hour it's just me and the pavement.

On a hard run you can only think about a few things. The first is how much it sucks. Your lungs are burning and your body is submitting complaints to management.

But that pain pulls you into the present. You're not thinking about your mortgage or your résumé. You're thinking about putting one foot in front of the other. Getting to the next mile marker. Or realizing you just ran 5 miles out, which means you now have to run 5 miles back to your car and then operate a vehicle on legs that have stopped taking instructions.

For an overthinker, being forced into the present was exactly what I needed. The future was where my anxiety lived, and it had plenty of material. Running was the one place it couldn't follow me.

---

As an overachiever, the most mentally brutal thing is doing everything right and still missing. The job search is that feeling on repeat. How many applications get you an interview? How many interviews get you an offer? Nobody knows. It's like being told to hit a target and then having someone turn off the lights.

Running gave me targets I could see. Finish early. Keep my average pace under 8 minutes a mile. I could look at those goals, know they were reachable, and go get them. In a month that wasn't handing out many wins, those counted.

It also taught me something about resilience. You fall 20 times, you get up 21. You fall 300 times, you get up 301. You fall 4,000 times, you get up 4,001. The secret isn't talent. It's being too stubborn to stay down. This challenge was the physical version of that.

---

After I got back from Kilimanjaro, the return to normal life hit hard. You spend a big chunk of the year training for something few people do, you actually do it, and then it's just a regular Tuesday. The mission is over, and it's you and the silence. That's when complacency sneaks in.

This challenge gave me a mission again. And finishing 6 or 9 miles before most people are awake does something to your brain. If I can do this, maybe I can do anything. You start building a positive voice in your head.

You need that voice, because the negative one is always louder. It's the one that says you're not good enough and you can't do it. But it has a terrible track record. It's mean for the sake of being mean, and it's wrong more often than a weather app. Learning to turn it down and listen to the other one was one of the best things I got out of this month.

---

I wrote the first part of this at 93.7 miles, with 6.3 left.

On paper, 6.3 was nothing. I'd done 9 plenty of times. The problem was my legs. They had reached full tenderism: fall-off-the-bone, slow-cooked, baby-back-rib tender.

But I could see the finish line. As long as I could move and was still breathing, I was crossing it.

In my head, I'd already won. I won when I got out of bed instead of sleeping in. I won when I laced up. Those small decisions are what the big goal is actually made of.

I finished on Tuesday around 11 a.m. It took two runs: a 6-miler and then a 0.3-mile finish, because I ran out of time on the first one and had a haircut to get to. Priorities.

That last 6 was the hardest run of the challenge. My body was wearing out, holding a pace was a fight, and my splits showed it. It was one of my slowest runs of the month. Partway through, I had to invent a way to keep moving without hurting myself more, because an injury was the one thing I truly could not afford. What I landed on was somewhere between a hop and a zombie shuffle. Not elegant. Very cost-effective.

On every run, I pick a point in the distance and tell myself that if I reach it, I win. When I get there, I don't slow down. I pick another point. Then another.

> You can't take on 100 miles, or a layoff, all at once. But you can make it to the next tree.

---

I hate losing. I'd go as far as saying I hate losing more than I like winning. I've grown out of being a sore loser, mostly, but failing still gets to me. I think it comes from knowing what I'm capable of and falling short, and from always seeing a higher bar behind the one I just cleared.

A layoff also challenges your identity. The world isn't ending, but everything feels slightly off. My job was never my whole identity, but the work let me be who I am: solving problems, making plans, figuring things out under pressure. When that's gone, you have to ask what actually makes you you.

That question gave me some clarity. Why was I waiting for some Hail Mary before going after what I actually want? I want to be a better guitarist. I want to be in a band and make albums and EPs. I want to learn more instruments. I want to give back to my community, maybe through a program that helps people. I kept pushing those things off for my career or my next side business. They were never supposed to be mutually exclusive.

There's one more thing I want to be honest about. Society, patriarchy specifically, tells men that our value comes from having a stable job. So when you lose it, a voice starts asking what's wrong with you. Did you fail? Are you less than? Those thoughts didn't stay long, but they did show up.

---

I'm in a much better place now than when I started. I landed an opportunity I'm genuinely grateful for, and yes, it comes with health insurance, which I now appreciate the way most people appreciate oxygen. TextMags is in beta, early feedback has been positive, and while there are changes to make, it's the start of something that could grow into something big.

So now I'm on the other side saying "it gets better." And I keep asking myself whether that's true, or just something people say. Does it get better because of consistency and relentless effort?

I can't give a clean answer, because I'm saying this from a place of privilege. I made it through. A lot of people are still in the middle of it, doing everything right and still waiting. You control how you respond and how many times you get back up. But it's never 100% effort. There's always some luck involved, and pretending otherwise isn't fair to the people still grinding.

When I started this challenge, it felt like being on a ship in a violent storm with no idea when the skies would clear. For now, the water is a lot calmer.

---

I don't know what the next big challenge is yet. I'm glad I did this one, both to prove I could and because it gave me something steady during a month that was anything but.

My mile times improved a lot this month. I've always been a decent runner, but I haven't run like this in years. So the next phase is speed, not distance. The goal is a mile in the 5-minute range, and eventually under 5. I did it once when I was 14 and haven't come close since, which means my main competition is a teenager from years ago who didn't have a mortgage.

Would I recommend running 100 miles in a month? Yes. It's hard, but it's doable. Even if you walked every mile, you'd get there. Consistency is the hardest part, but it compounds, and one day you look up and realize you're somewhere much better than where you started.

---

To Chris and Darius, who got constant mileage updates from me this month, and to Neil and Jalen as well: thank you.

To my family, for backing me through everything this month threw at me, and to my dad for the most accurate description of a layoff ever put into words.

It takes a village. I'm grateful for mine.

---

Every one of the twenty-seven runs, with the mile splits, the pace chart and the calendar, is at 100miles.ericchemwor.com. That is the version with all the numbers in it.

— Eric`

const blogNote = 'September 2 to 22, 2026. Twenty-seven runs, eighteen mornings, 13h 15m on my feet. Every run with its mile splits is at 100miles.ericchemwor.com.'

// ── 2. Pictures ───────────────────────────────────────────────────────────

const photoCaption = `September 2026. 100 miles in a month, 27 runs, Smyrna and Atlanta and Austell.

In order: the bridge on the morning of the last run, contrails overhead, 6.3 miles to go. The same bridge straight down the middle. Under the pines on Sept 17, the second three-miler of the day. Looking up from the trail on the 19th. A caterpillar on the boardwalk on the 21st, between the second and third runs of a nine-mile day. The creek under the bridge on the 22nd. And the last one, calmer water, from the same morning.

The whole month, run by run with the splits, is at 100miles.ericchemwor.com.`

// ── inserts ───────────────────────────────────────────────────────────────

async function addPost() {
  const { data: existing } = await sb.from('blog_posts').select('id, published').eq('title', TITLE).maybeSingle()
  if (existing) {
    if (PUBLISH && !existing.published) {
      const { error } = await sb.from('blog_posts').update({ published: true }).eq('id', existing.id)
      if (error) throw new Error(`blog_posts: ${error.message}`)
      console.log('✓ blog_posts: "' + TITLE + '" flipped to published (id', existing.id + ')')
    } else {
      console.log('· blog_posts: "' + TITLE + '" already present (' + (existing.published ? 'published' : 'draft') + '), skipping.')
    }
    return
  }
  const { data, error } = await sb.from('blog_posts').insert({
    title: TITLE,
    filename: '100-Miles.doc',
    content,
    raw: null,
    note: blogNote,
    layer: 1,
    published: PUBLISH,
    created_at: '2026-09-23T12:00:00Z',
  }).select().single()
  if (error) throw new Error(`blog_posts: ${error.message}`)
  console.log('✓ blog_posts: ' + TITLE + ' (id', data.id + ')', PUBLISH ? 'published' : 'as a DRAFT')
}

async function addPhotos() {
  const { data: existing } = await sb.from('photos').select('id').eq('title', TITLE).maybeSingle()
  if (existing) { console.log('· photos: "' + TITLE + '" already present, skipping.'); return }
  const { data, error } = await sb.from('photos').insert({
    title: TITLE,
    caption: photoCaption,
    url: PHOTOS[0],
    slides: PHOTOS.slice(1),
  }).select().single()
  if (error) throw new Error(`photos: ${error.message}`)
  console.log('✓ photos: ' + TITLE + ' slideshow,', PHOTOS.length, 'frames (id', data.id + ')')
}

await addPost()
await addPhotos()
console.log('Done.', PUBLISH ? '' : 'The post is a draft: re-run with PUBLISH=1 to flip it, or use the Admin panel.')
