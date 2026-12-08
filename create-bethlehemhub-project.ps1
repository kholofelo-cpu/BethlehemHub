
$ErrorActionPreference = "Stop"


$Gh = "$env:ProgramFiles\GitHub CLI\gh.exe"
$Repo = "kholofelo-cpu/BethlehemHub"

if (-not (Test-Path $Gh)) {
    throw "GitHub CLI was not found at: $Gh"
}


& $Gh auth status
if ($LASTEXITCODE -ne 0) {
    throw "GitHub authentication failed. Run gh auth login first."
}

& $Gh repo view $Repo
if ($LASTEXITCODE -ne 0) {
    throw "Cannot access repository $Repo."
}

function Invoke-Gh {
    param([string[]]$Arguments)

    $result = & $Gh @Arguments 2>&1
    if ($LASTEXITCODE -ne 0) {
        throw "GitHub CLI command failed: $($result -join "`n")"
    }

    return $result
}

# ------------------------------------------------------------
# 1. MILESTONES
# ------------------------------------------------------------

$Milestones = @(
    @{ Title = "M01 - Project Foundation & Database Setup"; Description = "Establish the application structure, database schema, relationships and API foundations." },
    @{ Title = "M02 - Authentication & User Management"; Description = "Implement registration, login, password recovery, user profiles and role-based access." },
    @{ Title = "M03 - Shop Management & Discovery"; Description = "Enable food and salon businesses to be registered, managed and discovered by customers." },
    @{ Title = "M04 - Food Ordering & Cart"; Description = "Implement food menus, shopping cart, checkout and customer food orders." },
    @{ Title = "M05 - Food Order Management & Delivery"; Description = "Enable food owners to process orders and drivers to manage deliveries." },
    @{ Title = "M06 - Salon & Nails Booking Management"; Description = "Implement salon services, availability, bookings and stylist workflows." },
    @{ Title = "M07 - Payments & Notifications"; Description = "Implement cash, card and EFT payments, payment verification and customer notifications." },
    @{ Title = "M08 - Admin Dashboard & Platform Management"; Description = "Provide administrators with platform-wide user, shop, order, booking and payment management." },
    @{ Title = "M09 - Testing, Security & Deployment"; Description = "Test the application, address security requirements and prepare production deployment." }
)

$ExistingMilestones = @(
    Invoke-Gh @(
        "api",
        "--paginate",
        "repos/$Repo/milestones?state=all&per_page=100",
        "--jq",
        ".[].title"
    )
)

foreach ($milestone in $Milestones) {
    if ($ExistingMilestones -contains $milestone.Title) {
        Write-Host "Milestone already exists: $($milestone.Title)" -ForegroundColor Yellow
    }
    else {
        Invoke-Gh @(
            "api",
            "-X", "POST",
            "repos/$Repo/milestones",
            "-f", "title=$($milestone.Title)",
            "-f", "description=$($milestone.Description)"
        ) | Out-Null

        Write-Host "Created milestone: $($milestone.Title)" -ForegroundColor Green
    }
}

# ------------------------------------------------------------
# 2. LABELS
# ------------------------------------------------------------

$Labels = @(
    @{ Name = "frontend"; Color = "1D76DB"; Description = "Frontend application work" },
    @{ Name = "backend"; Color = "0052CC"; Description = "Backend and API work" },
    @{ Name = "database"; Color = "5319E7"; Description = "Database design and implementation" },
    @{ Name = "authentication"; Color = "FBCA04"; Description = "Authentication and user access" },
    @{ Name = "food-ordering"; Color = "0E8A16"; Description = "Food ordering functionality" },
    @{ Name = "salon-booking"; Color = "D876E3"; Description = "Salon and nails booking functionality" },
    @{ Name = "payments"; Color = "B60205"; Description = "Payment processing and verification" },
    @{ Name = "notifications"; Color = "C2E0C6"; Description = "Email, phone and messaging notifications" },
    @{ Name = "admin"; Color = "5319E7"; Description = "Administration and platform management" },
    @{ Name = "testing"; Color = "006B75"; Description = "Testing and quality assurance" },
    @{ Name = "security"; Color = "B60205"; Description = "Security and access control" },
    @{ Name = "deployment"; Color = "C5DEF5"; Description = "Deployment and production readiness" },
    @{ Name = "enhancement"; Color = "A2EEEF"; Description = "New feature or improvement" },
    @{ Name = "bug"; Color = "D73A4A"; Description = "Something is not working correctly" },
    @{ Name = "priority:high"; Color = "B60205"; Description = "High priority" },
    @{ Name = "priority:medium"; Color = "FBCA04"; Description = "Medium priority" },
    @{ Name = "priority:low"; Color = "0E8A16"; Description = "Low priority" }
)

$ExistingLabels = @(
    Invoke-Gh @(
        "api",
        "--paginate",
        "repos/$Repo/labels?per_page=100",
        "--jq",
        ".[].name"
    )
)

foreach ($label in $Labels) {
    if ($ExistingLabels -contains $label.Name) {
        Write-Host "Label already exists: $($label.Name)" -ForegroundColor Yellow
    }
    else {
        Invoke-Gh @(
            "label",
            "create",
            $label.Name,
            "--repo", $Repo,
            "--color", $label.Color,
            "--description", $label.Description
        ) | Out-Null

        Write-Host "Created label: $($label.Name)" -ForegroundColor Green
    }
}

# ------------------------------------------------------------
# 3. ISSUE DEFINITIONS
# ------------------------------------------------------------

$Issues = @()

function Add-ProjectIssue {
    param(
        [string]$Title,
        [string]$Milestone,
        [string[]]$Labels,
        [string]$Description,
        [string[]]$AcceptanceCriteria,
        [string[]]$Dependencies = @()
    )

    $script:Issues += [PSCustomObject]@{
        Title = $Title
        Milestone = $Milestone
        Labels = $Labels
        Description = $Description
        AcceptanceCriteria = $AcceptanceCriteria
        Dependencies = $Dependencies
    }
}

# M01 - Project Foundation & Database Setup

Add-ProjectIssue "Initialize Bethlehem Hub Project" "M01 - Project Foundation & Database Setup" @("frontend","backend","enhancement","priority:high") "Set up the Bethlehem Hub repository and establish the development environment for the food ordering and salon booking platform." @("Frontend and backend projects have clear structures." ,"Environment configuration and example environment files are provided.","Development instructions are documented.","The application can be started locally.")

Add-ProjectIssue "Design and Create Database Schema" "M01 - Project Foundation & Database Setup" @("database","backend","priority:high") "Design and implement the database tables required for users, shops, menu items, services, orders, bookings, payments and notifications." @("Required tables and fields are created.","Primary keys and appropriate data types are defined.","Database migrations are included.","Schema supports both food and salon businesses.") @("Initialize Bethlehem Hub Project")

Add-ProjectIssue "Implement Database Relationships and Constraints" "M01 - Project Foundation & Database Setup" @("database","backend","priority:high") "Add foreign keys, unique constraints, indexes and validation rules to protect data integrity." @("Relationships between users, shops and transactions are enforced.","Duplicate booking prevention is implemented.","Order items belong to valid food orders.","Database constraints are documented.") @("Design and Create Database Schema")

Add-ProjectIssue "Configure Backend API Structure" "M01 - Project Foundation & Database Setup" @("backend","enhancement","priority:high") "Establish the backend API structure, configuration, error handling and database connectivity." @("API routes and controllers follow a consistent structure.","Environment variables are used for configuration.","Centralised error handling is implemented.","Database connection is verified.") @("Initialize Bethlehem Hub Project","Design and Create Database Schema")

Add-ProjectIssue "Configure Frontend Application Structure" "M01 - Project Foundation & Database Setup" @("frontend","enhancement","priority:high") "Establish the frontend application structure, routing, reusable components and API integration setup." @("Application routes are configured.","Reusable layout and interface components are established.","API service configuration is centralised.","The application is responsive and mobile-first.") @("Initialize Bethlehem Hub Project")

# M02 - Authentication & User Management

Add-ProjectIssue "Implement User Registration" "M02 - Authentication & User Management" @("frontend","backend","authentication","priority:high") "Allow customers and authorised business users to register with their full name, email, password, phone number, address and notification preference." @("Required registration fields are validated.","Email addresses are unique.","Passwords are securely hashed.","Notification preference supports phone, email or both.")

Add-ProjectIssue "Implement Email and Password Login" "M02 - Authentication & User Management" @("frontend","backend","authentication","security","priority:high") "Implement secure login using email address and password." @("Users can log in with valid credentials.","Invalid credentials are rejected safely.","Sessions or tokens are securely managed.","Users are directed according to their role.") @("Implement User Registration")

Add-ProjectIssue "Implement Forgot and Reset Password" "M02 - Authentication & User Management" @("frontend","backend","authentication","security","priority:medium") "Allow users to request a password reset and securely choose a new password." @("Password reset requests can be submitted.","Reset tokens or links expire securely.","Passwords are updated securely.","Users receive appropriate confirmation.") @("Implement Email and Password Login")

Add-ProjectIssue "Implement Role-Based Access Control" "M02 - Authentication & User Management" @("backend","frontend","authentication","security","priority:high") "Enforce permissions for Customer, Food Owner, Salon Owner, Driver, Stylist and Admin roles." @("Each role has defined permissions.","Protected API routes reject unauthorised requests.","Frontend navigation respects user permissions.","Users cannot access another role's restricted actions.") @("Implement Email and Password Login")

Add-ProjectIssue "Implement User Profile Management" "M02 - Authentication & User Management" @("frontend","backend","authentication","priority:medium") "Allow users to view and update their profile information and notification preferences." @("Users can view their profile.","Users can update permitted personal details.","Phone and address information can be maintained.","Notification preferences can be changed.") @("Implement User Registration","Implement Role-Based Access Control")

# M03 - Shop Management & Discovery

Add-ProjectIssue "Implement Shop Registration and Management" "M03 - Shop Management & Discovery" @("frontend","backend","enhancement","priority:high") "Allow food and salon owners to register and manage their business information." @("Food and salon shops can be created.","Shop owners can update their shop details.","Shop category and owner relationship are stored.","Admin can manage shop status.") @("Implement Role-Based Access Control")

Add-ProjectIssue "Implement Shop Categories" "M03 - Shop Management & Discovery" @("frontend","backend","enhancement","priority:medium") "Organise businesses into Food and Hair Salon + Nails categories." @("Food and salon categories are available.","Each shop has an appropriate category.","Category information is displayed consistently.") @("Implement Shop Registration and Management")

Add-ProjectIssue "Implement Shop Listing, Search and Filtering" "M03 - Shop Management & Discovery" @("frontend","backend","enhancement","priority:high") "Allow customers to browse, search and filter available food and salon businesses." @("Active shops are listed.","Customers can search by shop name.","Customers can filter by category.","Inactive shops are not presented as available.") @("Implement Shop Categories")

Add-ProjectIssue "Implement Shop Details Page" "M03 - Shop Management & Discovery" @("frontend","backend","enhancement","priority:medium") "Display business details, contact information, services or menus and relevant availability." @("Shop details are loaded from the API.","Food shops display menu information.","Salon shops display service information.","Unavailable or inactive shops are handled clearly.") @("Implement Shop Listing, Search and Filtering")

# M04 - Food Ordering & Cart

Add-ProjectIssue "Implement Food Menu Management" "M04 - Food Ordering & Cart" @("frontend","backend","food-ordering","priority:high") "Allow food owners to create, update and manage menu items, prices and availability." @("Food owners can add menu items.","Items include names, descriptions and prices.","Owners can update item availability.","Customers only see available items.") @("Implement Shop Registration and Management")

Add-ProjectIssue "Implement Shopping Cart" "M04 - Food Ordering & Cart" @("frontend","food-ordering","priority:high") "Allow customers to add food items to a cart, update quantities and remove items." @("Customers can add and remove items.","Quantities can be updated.","Subtotal is calculated correctly.","Cart contents are associated with the correct shop.") @("Implement Food Menu Management")

Add-ProjectIssue "Implement Food Checkout" "M04 - Food Ordering & Cart" @("frontend","backend","food-ordering","payments","priority:high") "Create the food checkout flow with delivery address, order summary and payment method selection." @("Order subtotal is displayed.","A fixed R30 delivery fee is applied.","Cash, Card and EFT options are available.","Final order total is calculated correctly.") @("Implement Shopping Cart")

Add-ProjectIssue "Implement Food Order Creation" "M04 - Food Ordering & Cart" @("backend","database","food-ordering","priority:high") "Create food orders and order items from validated checkout information." @("Orders are linked to the customer and shop.","Order items and quantities are saved.","Initial order status is PENDING.","Failed card payments do not create confirmed orders.") @("Implement Food Checkout")

Add-ProjectIssue "Implement Customer Food Order History" "M04 - Food Ordering & Cart" @("frontend","backend","food-ordering","priority:medium") "Allow customers to view their previous and current food orders." @("Customers see only their own orders.","Order details and item summaries are displayed.","Order status is visible.","Order history is ordered by date.") @("Implement Food Order Creation")

# M05 - Food Order Management & Delivery

Add-ProjectIssue "Implement Food Owner Dashboard" "M05 - Food Order Management & Delivery" @("frontend","backend","food-ordering","priority:high") "Provide food owners with an overview of incoming orders and order processing activity." @("Food owners see orders for their shop.","Orders are grouped or filtered by status.","Order details are accessible.","Unauthorised shop data is hidden.") @("Implement Food Order Creation","Implement Role-Based Access Control")

Add-ProjectIssue "Implement Food Order Status Management" "M05 - Food Order Management & Delivery" @("frontend","backend","food-ordering","priority:high") "Allow food owners to update order statuses through the agreed workflow." @("Supported statuses are PENDING, ACCEPTED, PREPARING, READY, ON_THE_WAY, DELIVERED and CANCELLED.","Invalid status transitions are rejected.","Customers can see status updates.","Status changes are recorded.") @("Implement Food Owner Dashboard")

Add-ProjectIssue "Implement Driver Dashboard" "M05 - Food Order Management & Delivery" @("frontend","backend","food-ordering","priority:high") "Provide drivers with access to deliveries assigned to them." @("Drivers can view assigned deliveries.","Delivery details and addresses are displayed.","Drivers cannot access unassigned restricted orders.","Delivery status is visible.") @("Implement Food Order Status Management")

Add-ProjectIssue "Implement Food Delivery Tracking" "M05 - Food Order Management & Delivery" @("frontend","backend","food-ordering","priority:medium") "Allow delivery progress to be tracked from dispatch through delivery completion." @("ON_THE_WAY status is supported.","Delivery status updates are recorded.","Customers can view delivery progress.","DELIVERED status completes the delivery workflow.") @("Implement Driver Dashboard")

# M06 - Salon & Nails Booking Management

Add-ProjectIssue "Implement Salon Services Management" "M06 - Salon & Nails Booking Management" @("frontend","backend","salon-booking","priority:high") "Allow salon owners to manage services, descriptions and prices." @("Owners can create and edit services.","Each service has a price and description.","Unavailable services can be disabled.","Customers see available services.") @("Implement Shop Registration and Management")

Add-ProjectIssue "Implement Salon Availability and Time Slots" "M06 - Salon & Nails Booking Management" @("frontend","backend","database","salon-booking","priority:high") "Allow salon owners to configure available days and appointment time slots." @("Working days and time slots can be configured.","Unavailable slots cannot be booked.","Booking conflicts are prevented.","Availability reflects existing bookings.") @("Implement Salon Services Management","Implement Database Relationships and Constraints")

Add-ProjectIssue "Implement Customer Salon Booking" "M06 - Salon & Nails Booking Management" @("frontend","backend","salon-booking","payments","priority:high") "Allow customers to select a salon service, appointment slot and service location." @("Customers can select available services and time slots.","Go to Salon has a R0 additional fee.","Home Service adds R30.","Booking begins with PENDING status.","Double booking is prevented.") @("Implement Salon Availability and Time Slots")

Add-ProjectIssue "Implement Booking Management for Salon Owners" "M06 - Salon & Nails Booking Management" @("frontend","backend","salon-booking","priority:high") "Allow salon owners to view, accept, confirm and manage customer bookings." @("Owners see bookings for their salon.","Bookings can be accepted or confirmed.","Bookings can be cancelled where permitted.","Customers can see booking status changes.") @("Implement Customer Salon Booking")

Add-ProjectIssue "Implement Stylist Dashboard and Booking Status" "M06 - Salon & Nails Booking Management" @("frontend","backend","salon-booking","priority:medium") "Allow stylists to view assigned appointments and update service progress." @("Stylists see their assigned bookings.","STARTED and COMPLETED statuses are supported.","Unauthorised bookings are inaccessible.","Booking completion is reflected for the customer.") @("Implement Booking Management for Salon Owners","Implement Role-Based Access Control")

# M07 - Payments & Notifications

Add-ProjectIssue "Implement Cash, Card and EFT Payments" "M07 - Payments & Notifications" @("frontend","backend","payments","priority:high") "Implement payment method selection and payment processing workflows for cash, card and EFT." @("Cash payment selection is supported.","Card payments use a payment provider or approved integration.","EFT payment instructions are available.","Payment records are associated with the correct order or booking.","Failed card payments do not create an order or booking.") @("Implement Food Checkout","Implement Customer Salon Booking")

Add-ProjectIssue "Implement EFT Proof of Payment Verification" "M07 - Payments & Notifications" @("frontend","backend","payments","priority:high") "Allow customers to upload EFT proof of payment and owners to verify submitted payments." @("Customers can submit proof of payment.","Proof files are securely stored.","Owners can approve or reject submitted proof.","Payment status changes are recorded.") @("Implement Cash, Card and EFT Payments")

Add-ProjectIssue "Integrate Email and Phone Notifications" "M07 - Payments & Notifications" @("backend","notifications","priority:high") "Send order, booking and payment notifications through the user's selected notification channels." @("Email notifications are supported.","Phone notifications use an approved provider.","Phone, Email or Both preferences are respected.","Notifications are sent for relevant status changes.","Notification delivery attempts are recorded.") @("Implement User Registration","Implement Food Order Status Management","Implement Booking Management for Salon Owners")

Add-ProjectIssue "Implement Payment Status Management" "M07 - Payments & Notifications" @("frontend","backend","payments","priority:high") "Manage payment statuses across orders and bookings." @("UNPAID, PAID and AWAITING_VERIFICATION statuses are supported.","Payment status is visible to authorised users.","Only authorised owners or admins can verify EFT payments.","Payment status changes are auditable.") @("Implement Cash, Card and EFT Payments","Implement EFT Proof of Payment Verification")

# M08 - Admin Dashboard & Platform Management

Add-ProjectIssue "Implement Admin Dashboard" "M08 - Admin Dashboard & Platform Management" @("frontend","backend","admin","priority:medium") "Provide administrators with a platform overview and access to administrative functions." @("Admin-only dashboard is available.","Key user, shop and transaction information is displayed.","Access is restricted to Admin users.") @("Implement Role-Based Access Control")

Add-ProjectIssue "Implement Admin Shop and User Management" "M08 - Admin Dashboard & Platform Management" @("frontend","backend","admin","priority:high") "Allow administrators to manage user accounts and shop registrations." @("Admins can view users and shops.","Permitted account and shop status changes are supported.","Administrative actions are protected.","Changes are recorded.") @("Implement Admin Dashboard","Implement Shop Registration and Management")

Add-ProjectIssue "Implement Platform-Wide Orders, Bookings and Payments Management" "M08 - Admin Dashboard & Platform Management" @("frontend","backend","admin","payments","priority:high") "Allow administrators to review and manage platform-wide orders, bookings and payment records." @("Admins can view food orders across shops.","Admins can view salon bookings across shops.","Admins can review payment records and statuses.","Administrative access is audited.") @("Implement Admin Dashboard","Implement Food Order Creation","Implement Customer Salon Booking","Implement Payment Status Management")

# M09 - Testing, Security & Deployment

Add-ProjectIssue "Implement Backend and API Testing" "M09 - Testing, Security & Deployment" @("backend","testing","security","priority:high") "Create automated tests for backend services, APIs, permissions and business rules." @("Authentication and authorisation are tested.","Food order and salon booking APIs are tested.","Payment workflows are tested.","Validation and error responses are tested.","Booking conflicts and data integrity are tested.") @("Configure Backend API Structure","Implement Role-Based Access Control")

Add-ProjectIssue "Implement Frontend, Integration and End-to-End Testing" "M09 - Testing, Security & Deployment" @("frontend","testing","priority:high") "Test customer, owner, driver, stylist and admin workflows across the application." @("Registration and login flows are tested.","Food ordering workflow is tested.","Salon booking workflow is tested.","Payment and notification flows are tested.","Mobile and desktop layouts are checked.") @("Configure Frontend Application Structure","Implement Food Order Creation","Implement Customer Salon Booking")

Add-ProjectIssue "Prepare Application for Production Deployment" "M09 - Testing, Security & Deployment" @("backend","frontend","security","deployment","priority:high") "Prepare the application and infrastructure for secure production deployment." @("Production environment variables are configured securely.","Build and deployment instructions are documented.","Database migrations can be applied safely.","HTTPS and secure authentication settings are configured.","Production health checks and error logging are available.") @("Implement Backend and API Testing","Implement Frontend, Integration and End-to-End Testing")

# ------------------------------------------------------------
# 4. CREATE ISSUES WITHOUT DUPLICATING EXISTING TITLES
# ------------------------------------------------------------

$ExistingIssues = @(
    Invoke-Gh @(
        "issue",
        "list",
        "--repo", $Repo,
        "--state", "all",
        "--limit", "1000",
        "--json", "title",
        "--jq", ".[].title"
    )
)

$CreatedCount = 0
$SkippedCount = 0

foreach ($issue in $Issues) {
    if ($ExistingIssues -contains $issue.Title) {
        Write-Host "Issue already exists: $($issue.Title)" -ForegroundColor Yellow
        $SkippedCount++
        continue
    }

    $body = @"
## Description

$($issue.Description)

## Acceptance Criteria

$(
    ($issue.AcceptanceCriteria | ForEach-Object { "- [ ] $_" }) -join "`n"
)

## Dependencies

$(
    if ($issue.Dependencies.Count -gt 0) {
        $issue.Dependencies | ForEach-Object { "- $_" } | Out-String
    }
    else {
        "- No specified dependencies."
    }
)

## Notes

- Confirm the implementation follows the Bethlehem Hub project requirements.
- Add relevant tests and update documentation where necessary.
"@

    $labelsArgument = $issue.Labels -join ","

    Invoke-Gh @(
        "issue",
        "create",
        "--repo", $Repo,
        "--title", $issue.Title,
        "--body", $body,
        "--milestone", $issue.Milestone,
        "--label", $labelsArgument
    ) | Out-Null

    Write-Host "Created issue: $($issue.Title)" -ForegroundColor Green
    $CreatedCount++
}

# ------------------------------------------------------------
# 5. SUMMARY
# ------------------------------------------------------------

Write-Host ""
Write-Host "============================================" -ForegroundColor Cyan
Write-Host " BETHLEHEM HUB GITHUB SETUP COMPLETE" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "Repository: $Repo"
Write-Host "Milestones in plan: $($Milestones.Count)"
Write-Host "Labels in plan: $($Labels.Count)"
Write-Host "Issues in plan: $($Issues.Count)"
Write-Host "Issues created this run: $CreatedCount" -ForegroundColor Green
Write-Host "Issues skipped as duplicates: $SkippedCount" -ForegroundColor Yellow
Write-Host ""
Write-Host "Open your repository to review the results:"
Write-Host "https://github.com/$Repo/milestones"
Write-Host "https://github.com/$Repo/issues"
