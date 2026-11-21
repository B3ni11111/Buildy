> Purpose: source briefing for a NotebookLM podcast: what is in Benny's AWS account today, and how to turn it into an organization with separate accounts for Buildy.

# Benny's AWS account: what's there, and how to grow it into an organization

## The situation

Benny is a developer learning AWS. He has one AWS account. Over the last few months he used it for everything: practice projects, a shop app called MyShop, his personal website, and Buildy, an app for residents of Israeli apartment buildings.

Now he wants to do it properly: one AWS Organization, where his current account becomes the "management account", and a separate member account for each environment of Buildy: first buildy-staging, later buildy-prod. Each member account will have its own identity for Terraform, the tool that builds the cloud setup from code.

Before doing that, he ran a read-only audit of the account. Nothing was changed. This is what it found, and what it means.

## Basic words

- **AWS account**: a container for cloud resources with its own bill. Everything you create lives inside one account.
- **Root user**: the email and password that created the account. It can do anything, including close the account. It should almost never be used.
- **IAM user**: a named login inside the account, with only the permissions you give it. Access keys let a program (like the AWS command line) act as that user.
- **MFA**: a second step when logging in, like a code from a phone app.
- **Region**: a physical AWS location, like us-east-1 in Virginia. Most resources live in one region.
- **AWS Organization**: a group of AWS accounts under one parent account, with one combined bill and shared guardrails.
- **Management account**: the parent account of the organization. It can create accounts and reach into all of them, and organization guardrails don't apply to it. That's why it should hold no apps.
- **Member account**: a child account in the organization, fully separate from the others. A mistake in one cannot touch another.

## What the audit found

### Who can log in
- Benny uses the command line as an IAM user called benny-cli, not as root. That's good. benny-cli has full admin rights, and its access key is about five months old.
- A second IAM user, buildy-app-dev, can only read and write one storage bucket: the one where Buildy saves uploaded files during local development.
- The root user has MFA turned on. Also good.
- **The most important finding:** the root user has an access key. A root access key can do anything and can't be limited. If it leaks, someone owns the whole account. Deleting it is the first step.

### Where things are
AWS has 18 regions enabled for this account. 17 are empty. Everything sits in one region, us-east-1.

### What belongs to which project
- **MyShop (practice, will be deleted after moving to free hosting):** two small virtual servers (stopped), six small serverless functions, an API, a small database table, three Amplify hosting apps, and a login pool with seven test users.
- **Personal website:** the domain bennybar.dev, a content delivery network in front of it, and a storage bucket that is open to the public on purpose, because it holds the website files.
- **Buildy, in use today:** the login pool that Buildy's local development uses, the storage bucket for uploaded files, the buildy-app-dev user, and the Amplify app that hosts Buildy's staging and production front end. A second login pool belongs to Buildy production.
- **Buildy experiments and leftovers:** an old Amplify "sandbox" whose last update failed, two broken deployment stacks that failed to delete, and a "Buildy-marketplace" app whose last build failed.
- **Shared tools:** a CDK setup, an older AWS deployment tool, which won't be needed once Terraform is used.

### What costs money while nothing is happening
Very little, about two dollars a month plus the yearly domain renewal. The two stopped servers still pay for their disks. A stopped server doesn't cost compute, but its disk keeps costing until the server is terminated. The domain's DNS zone costs fifty cents a month. None of the expensive idle items exist: no database server, no load balancer, no NAT gateway, no running server.

A monthly budget of ten dollars already exists, with email alerts at 85% and 100% of spending and when the forecast passes 100%.

## Can this account become the management account?

Yes. AWS doesn't require an empty account to create an organization. But the best practice is that the management account holds no apps, so the plan is to empty it step by step.

The catch: Buildy's local development depends on the login pool, the storage bucket and the app user that live here today. They have to be rebuilt in the new staging account first, and only then removed here. A login pool can't be moved between accounts, so the two test users will sign up again. Google sign-in must also be pointed at the new login pool.

One thing to check first: newer AWS accounts may be on the credit-based Free plan. Creating an organization moves the account to the paid plan. It's worth looking at the billing page before starting.

## The cleanup, in order, and why

1. **Delete the root access key.** It's the biggest risk, and nothing depends on it.
2. **Replace benny-cli's old access key** with a new one. Old admin keys are a risk.
3. **Back up MyShop data** that is worth keeping. Deleting is final.
4. **Move MyShop to free hosting and check it works**, then remove its web address from the domain. That way there's no downtime and no address pointing at nothing.
5. **Delete MyShop from AWS.** Delete whole deployment stacks first, so their parts are removed together, then the leftovers by hand. Terminate the two servers so their disks stop costing money.
6. **Delete practice leftovers and old Buildy experiments**, including the broken stacks. They're unused clutter, and one of them stores Google sign-in settings.
7. **Create the organization and the buildy-staging account**, and rebuild Buildy's login, storage and app user there with Terraform.
8. **Delete the old Buildy pieces** from the management account once staging works.
9. **Decide where the personal website goes.** The domain itself can stay in the management account.
10. **Turn on account-wide "block public access" for storage** once no bucket needs to be public. It prevents future accidents.

## What to add, and what it costs

- **The organization:** free. One bill, one place to create accounts, and guardrails.
- **The buildy-staging account, later buildy-prod:** free. You pay only for what runs inside. Each account needs its own email address. A Gmail trick works well: name+buildy-staging@gmail.com reaches the same inbox.
- **A terraform-deploy identity in each member account:** free. The recommended way is a role, a set of permissions that Benny's laptop "steps into", rather than another user with permanent keys.
- **MFA on root:** already on here. Member accounts created by the organization start without a root password, and can be locked down centrally.
- **Budget alert:** already exists. Once the organization exists, it covers all the accounts together.

## How it works at the end

Picture a family. The management account is the parent. It pays the bills and creates the children, and it holds no apps. buildy-staging and buildy-prod are the children, each in its own house.

On Benny's laptop there is one real login, for the management account. For each child account, there is a "profile" that says: start with my real login, then step into the terraform-deploy role in that child account.

Terraform's staging folder names the staging profile and the staging account number. If it ever finds itself in the wrong account, it refuses to run. So deploying staging can never accidentally change production.
