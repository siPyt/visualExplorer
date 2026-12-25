// All identifiers, record extracts, criteria and site decisions below are fictional.
const PharmaStudy = (() => {
  "use strict";
  const fda = "https://www.fda.gov/regulatory-information/search-fda-guidance-documents/";
  const eu = "https://health.ec.europa.eu/document/download/";
  const cfr = "https://www.ecfr.gov/current/title-21/chapter-I/subchapter-";
  const sources = {
    gmp: ["21 CFR 211.100 · Procedures and deviations",
      cfr + "C/part-211/subpart-F/section-211.100"],
    records: ["21 CFR 211.192 · Record review and investigations",
      cfr + "C/part-211/subpart-J/section-211.192"],
    equipment: ["21 CFR 211.68 · Automated equipment",
      cfr + "C/part-211/subpart-D/section-211.68"],
    integrity: ["FDA guidance · Drug CGMP data integrity",
      fda + "data-integrity-and-compliance-drug-cgmp-questions-and-answers"],
    mhra: ["UK MHRA guidance · Data integrity, §3.10",
      "https://www.gov.uk/government/publications/guidance-on-gxp-data-integrity"],
    csv: ["EU GMP Annex 11 · Computerised systems, §§4, 10",
      eu + "8d305550-dd22-4dad-8463-2ddb4a1345f1_en?filename=annex11_01-2011_en.pdf"],
    qualification: ["EU GMP Annex 15 · Qualification and validation, §§3, 11",
      eu + "7c6c5b3c-4902-46ea-b7ab-7608682fb68d_en?filename=2015-10_annex15.pdf"],
    validation: ["FDA guidance · Process validation, Stage 2",
      fda + "process-validation-general-principles-and-practices"],
    scope: ["FDA guidance · Part 11 scope and application",
      fda + "part-11-electronic-records-electronic-signatures-scope-and-application"],
    closed: ["21 CFR 11.10 · Closed systems", cfr + "A/part-11/subpart-B/section-11.10"],
    meaning: ["21 CFR 11.50 · Signature information", cfr + "A/part-11/subpart-B/section-11.50"],
    link: ["21 CFR 11.70 · Link to the record", cfr + "A/part-11/subpart-B/section-11.70"],
    isa: ["ISA-88 Part 1 · Models and terminology", "https://www.isa.org/standard/isa-88-00-01"],
    batch: ["Emerson · DeltaV Batch Executive",
      "https://www.emerson.com/is/content/emerson/en/systems-and-software/" +
      "deltav-distributed-control-system-dcs/product-data-sheets/documents/deltav-batch-executive.pdf"],
    quality: ["FDA guidance · ICH Q10, §§3.2.2 and 3.2.3",
      fda + "q10-pharmaceutical-quality-system"],
    water: ["WHO TRS 1033 Annex 3 · Water for pharmaceutical use, §12",
      "https://www.who.int/publications/m/item/annex-3-trs-1033"],
  };

  // Each option has feedback. Print and screen use the same key.
  const topics = [
    {
      id: "gmp", name: "GMP and ALCOA+", title: "Can you reconstruct the original count?",
      lead: "Good manufacturing practice (GMP) relies on people following approved procedures " +
        "and keeping evidence of what happened. ALCOA stands for attributable, legible, " +
        "contemporaneous, original and accurate. The plus adds four more checks.",
      example: "Carton counter · Job K17",
      rows: [
        ["Attributable and legible", "09:12 · Counter 2 records 960 cartons under “Shift A”.",
          "You can read the value and identify the device. A shift name alone cannot identify " +
            "the person who confirmed it. Look for the linked individual action and device " +
            "identity."],
        ["Contemporaneous", "10:05 · Maya enters 960 and cites the 09:12 event.",
          "Distinguish when the event occurred from when the entry was made. Preserve both " +
            "times. Check why the entry was late and follow the site procedure for documenting " +
            "the delay."],
        ["Original and accurate", "10:11 · A verified recount supports a correction to 958.",
          "Keep the initial record or a verified true copy with its context. Link the recount, " +
            "person, reason and time to the correction. Check why the two counts differ before " +
            "relying on either."],
        ["What the plus adds", "The export shows only 958 and omits the history.",
          "Complete includes relevant earlier data. Consistent means the sequence makes sense. " +
            "Enduring means the record survives retention. Available means authorized " +
            "reviewers can retrieve it with its context."],
      ],
      takeaway: "ALCOA+ is a memory aid. Try rebuilding the event from the export alone. " +
        "Anything you have to guess tells you which evidence to request.",
      refs: ["gmp","integrity","mhra"], related: ["pharma.html?case=2","Compare two final counts"],
      checks: [
        {
          ask: "A printout shows 958. Which evidence best explains the change from 960?",
          correct: 1, choices: [
            ["A second signed print of 958 made after the shift ended",
              "Two copies repeat the same gap in the history."],
            ["The original event, linked correction and recount record",
              "Together they show what changed, who recorded it and what supported the " +
              "correction."],
            ["The shift roster and list of people authorized to correct counts",
              "A roster lists possible participants. It cannot establish who performed the " +
              "edit."],
          ],
        },
        {
          ask: "An archive lists the correct file. Its only viewer is retired and nobody can " +
            "retrieve the history. Which property is most directly in doubt?",
          correct: 2, choices: [
            ["Contemporaneous",
              "The recording time could still be correct. The current problem is retrieval."],
            ["Attributable",
              "The file may still identify the author. Access to the history is the missing " +
              "capability."],
            ["Available",
              "Keeping a file name does little for a reviewer who cannot retrieve and read the " +
              "record."],
          ],
        },
      ],
    },
    {
      id: "validation", name: "System validation", title: "Trace a requirement to a test result",
      lead: "Computer system validation (CSV) builds evidence that the configured system " +
        "serves its intended use. Choose tests based on risk. This example uses three " +
        "qualification stages to organize evidence for a packaging report.",
      example: "Requirement R17 · Show missing counts as MISSING, never as zero",
      rows: [
        ["Installation qualification · IQ",
          "IQ-4 lists report build 6, template C and the approved drawing.",
          "Compare the installed components and versions with the approved design. A matching " +
            "inventory says which configuration was installed. It cannot show how a missing " +
            "value behaves."],
        ["Operational qualification · OQ",
          "OQ-8 tests a real zero, a positive count and a missing input.",
          "Define the expected display for each case before execution. Actual outputs are 0, " +
            "15 and 0. The last result violates R17. Preserve the failure and document its " +
            "assessment."],
        ["Performance qualification · PQ",
          "PQ-3 covers the complete routine shift report and review.",
          "With prerequisites met, representative users and records exercise the intended " +
            "workflow under expected conditions. Confirm the reviewers can tell a gap from a " +
            "valid count on the retained report."],
        ["Traceability", "R17 cites OQ-8. A later passing test identifies only “latest build”.",
          "Link each requirement and risk to the test, acceptance criteria, actual evidence, " +
            "version, exceptions and disposition. The retest needs an identifiable build. Keep " +
            "the failed run linked too."],
      ],
      takeaway: "The evidence for R17 stays open. A successful installation and an " +
        "unidentified retest leave a specific gap. Qualification stages can be combined when " +
        "justified. These example IDs and stages are a study convention.",
      refs: ["equipment","csv","qualification","validation"],
      related: ["pharma.html?case=4","Trace a recipe revision"],
      checks: [
        {
          ask: "Which test most directly distinguishes a missing value from a genuine zero?",
          correct: 0, choices: [
            ["Check both outputs against R17 on the identified build",
              "The paired challenge exposes the exact failure that R17 is intended to prevent."],
            ["Compare installed files with the approved inventory",
              "This supports installation evidence. The display behavior still needs a " +
              "challenge."],
            ["Review a month of reports containing only positive values",
              "Routine examples with no gaps or zeros cannot distinguish those two cases."],
          ],
        },
        {
          ask: "The OQ-8 exception has been resolved. Which item best supports PQ for this " +
            "intended use?",
          correct: 2, choices: [
            ["The supplier’s signed installation record with a list of enabled functions",
              "The installation record says little about the configured workflow at this site."],
            ["The approved design sketch showing how the reviewer should see MISSING",
              "A sketch documents intent. It lacks observed results."],
            ["Routine reports tested with intended users against criteria",
              "This demonstrates the configured reporting and review workflow in " +
              "representative use."],
          ],
        },
      ],
    },
    {
      id: "part11", name: "21 CFR Part 11", title: "What exactly did the reviewer sign?",
      lead: "Part 11 addresses electronic records and electronic signatures. First identify " +
        "the underlying FDA record requirement, often called the predicate rule. Establish " +
        "which record the site relies on and how it uses electronic signatures. This example " +
        "assumes an in-scope electronic record in a closed system where the responsible " +
        "organization controls access.",
      example: "Record K22 · Revision 3",
      rows: [
        ["Record scope",
          "The site relies on the electronic packaging record. A printout travels with the " +
          "job.",
          "Identify the required content and the record used to perform the regulated " +
            "activity. The presence of paper alone cannot settle Part 11 scope. FDA guidance " +
            "discusses hybrid arrangements and enforcement discretion."],
        ["Closed system controls",
          "The edit history shows a count correction after the first review.",
          "An audit trail records the history of actions. Look for authorized access, who " +
            "changed what and when, and preservation of prior information. Validation, " +
            "retention and accurate copies also matter. A visible audit log alone cannot " +
            "establish compliance."],
        ["Signature information", "Lin Chen · 14 May 2026, 14:26 UTC · Count verified · Rev 3",
          "Find the signer’s printed name, signing date and time, and meaning. Include that " +
            "information in the human-readable record. Count verification addresses a specific " +
            "action."],
        ["Link to the record",
          "Rev 4 now shows a different count. The signature still refers to Rev 3.",
          "Verify the link between the signature and what was signed. Inspect the revision " +
            "history and applicable review procedure. Rev 3 evidence cannot establish who " +
            "reviewed the new count."],
      ],
      takeaway: "Read the signed statement literally. Identify the exact record, the action, " +
        "the signer and the time. Then check what changed afterwards and what review remains.",
      refs: ["scope","closed","meaning","link"],
      related: ["pharma.html?case=3","Review a signed packaging record"],
      checks: [
        {
          ask: "The human-readable copy shows a full name and signing date and time beside a " +
            "check mark. What signature information is missing?",
          correct: 2, choices: [
            ["The signer’s assigned shift",
              "The shift pattern cannot tell the reader which action was signed."],
            ["The report printer ID",
              "The printer identifies the output device. It cannot explain the signer's " +
              "action."],
            ["The meaning of the signature",
              "The reader needs to distinguish actions such as count verification and " +
              "approval."],
          ],
        },
        {
          ask: "A team prints every report but relies on the electronic history for required " +
            "reviews. Where should its scope assessment begin?",
          correct: 1, choices: [
            ["Use the system inventory to classify all screens as required records",
              "Identify each regulated record and its actual use before deciding the scope."],
            ["Map required records to the electronic data actually used",
              "A printed companion can coexist with an electronic record used in regulated " +
              "work."],
            ["Limit the assessment to printouts because paper copies are filed",
              "That ignores how the site actually performs the required review."],
          ],
        },
      ],
    },
    {
      id: "isa88", name: "ISA-88 batch control", title: "Which task ran on which equipment?",
      lead: "ISA-88 is a standard for batch control. A batch record has two stories. The " +
        "procedural model describes the work requested. The physical model identifies " +
        "equipment that can carry it out. Match them using the actual run, time and assigned " +
        "unit.",
      example: "Packaging job K28 · A simplified ISA-88 example",
      rows: [
        ["Procedure and unit procedure", "Package Order contains the unit procedure Prepare Line.",
          "A procedure organizes the job. A unit procedure groups work for a unit. Here " +
            "Prepare Line is assigned to packaging unit L2. The same instruction could appear " +
            "in another run on L3."],
        ["Operation and phase",
          "Prepare Line contains Check Print. Its Verify Code phase ends at 08:14.",
          "An operation groups tasks. A phase describes a specific procedural task. Here " +
            "Verify Code ends before a second check. Its end time alone cannot establish when " +
            "the operation ended."],
        ["Physical model", "Packaging cell · Unit L2 · Print station · Scanner",
          "In this example the unit contains a print station modeled as an Equipment Module. " +
            "It uses a scanner modeled as a Control Module. These equipment assignments are " +
            "site choices. A phase and a module describe different things."],
        ["Master and control recipe",
          "Master revision 9 is current today. Job K28 used a control recipe derived from " +
          "revision 8.",
          "The master provides the approved template in this example. The control recipe for " +
            "one batch captures run-specific details. Match the executed version, unit " +
            "assignment and phase history to K28."],
      ],
      official: "The DeltaV Batch Executive coordinates control recipe execution and " +
        "communication with controller phases. It generates batch history. The packaging names " +
        "in this lesson are fictional.",
      takeaway: "For K28 you can identify the task, unit and source revision. To establish " +
        "completion of the whole job, examine the parent execution history and remaining work.",
      refs: ["isa","batch"], related: ["index.html?dd=15","Open the Chapter 15 batch exercises"],
      checks: [
        {
          ask: "The event list contains Verify Code on L2 and L3 at the same time. Which link " +
            "identifies the event for K28?",
          correct: 1, choices: [
            ["The phase name and end time in the combined event list",
              "Both lines share those values. Neither identifies the run uniquely."],
            ["The K28 execution ID, control recipe and assigned unit",
              "These tie the requested work to the actual equipment used for this job."],
            ["The current master recipe and its list of eligible units",
              "The current template cannot establish which eligible unit ran an earlier job."],
          ],
        },
        {
          ask: "In the K28 example, which pair correctly names a procedural task and a " +
            "physical Equipment Module, in that order?",
          correct: 0, choices: [
            ["Verify Code and print station",
              "Verify Code is the phase. The print station is the equipment assembly modeled " +
              "as an Equipment Module."],
            ["Print station and Check Print",
              "The physical station comes first here. Check Print is an operation."],
            ["Prepare Line and Verify Code",
              "Both describe work, at unit procedure and phase level respectively."],
          ],
        },
      ],
    },
    {
      id: "capa", name: "Deviations and CAPA", title: "Did the fix address the cause?",
      lead: "A deviation is a departure from an expected procedure or condition. Corrective " +
        "and preventive action (CAPA) connects an investigation to measures that address " +
        "causes and reduce future risk. The response depends on risk, evidence and the quality " +
        "system.",
      example: "Deviation D41 · Duplicate carton totals",
      rows: [
        ["Observed event and scope", "Two reports contain duplicate totals after a shift change.",
          "Preserve the originals, document the departure and notify the designated reviewers. " +
            "Identify reports, lots and other lines using the same template. A shared template " +
            "is a reason to check scope. It cannot establish impact by itself."],
        ["Correction", "An authorized reviewer reconciles one total against its source.",
          "A traceable correction addresses that instance. Keep the earlier value and basis " +
            "for the change. The duplicate could recur on the next shift."],
        ["Cause and action",
          "Test records reproduce the duplicate only when two shifts share an export key.",
          "Challenge the explanation against affected and unaffected examples. If confirmed, " +
            "correcting the key design through change control addresses recurrence. Checking " +
            "other designs for the same risk can help prevent a first occurrence elsewhere."],
        ["Effectiveness",
          "The plan specifies 20 eligible shift changes with no duplicate and no missing " +
          "total.",
          "Assign an owner and review date. Count only eligible transitions and verify both " +
            "outcomes. Three routine daytime exports give no evidence at the shift boundary. " +
            "Twenty is a fictional criterion."],
      ],
      takeaway: "Be precise about what is closed. Correcting a total, implementing a design " +
        "change and demonstrating effectiveness each need different evidence.",
      refs: ["gmp","records","quality"], related: ["pharma.html?case=6","Review possible " +
        "impact across lots"],
      checks: [
        {
          ask: "A supervisor suggests retraining everyone. What would best test the proposed " +
            "export-key cause?",
          correct: 2, choices: [
            ["Compare staff training dates with the list of duplicated reports",
              "Attendance can document training. It cannot explain which combinations produce " +
              "a duplicate."],
            ["Reconcile the first corrected total against the source counter",
              "This tests the correction for one report."],
            ["Test shared and unique keys across matched shift changes",
              "Varying the proposed cause while holding the other factors steady helps " +
              "distinguish competing explanations."],
          ],
        },
        {
          ask: "Twenty exports were reviewed. Only eight covered a shift change. All were " +
            "clean. How much of the planned sample is complete?",
          correct: 0, choices: [
            ["8 of 20 eligible transitions, or 40%",
              "Eight qualify. Twelve more eligible transitions are needed under this example " +
              "plan."],
            ["20 of 20, or 100%",
              "The plan counts shift changes. Twelve of these exports never exercised that " +
              "condition."],
            ["0 of 20 because no duplicate occurred",
              "Clean eligible observations contribute to the sample too."],
          ],
        },
      ],
    },
    {
      id: "utilities", name: "Pharma utilities", title: "Does the trend represent the point of " +
        "use?",
      lead: "A utility such as water or compressed air can serve many parts of a facility. A " +
        "return sensor, a branch instrument and a sample at a use point answer different " +
        "questions. Start with the service, location, measurement, units and time. Then check " +
        "data quality and instrument status.",
      example: "Utility review · Three services on one dashboard",
      rows: [
        ["Water distribution", "Return · Conductivity 1.2 µS/cm · 09:00 · Good signal",
          "Conductivity reflects how readily the water carries current and is sensitive to " +
            "ions and temperature. Total organic carbon (TOC) measures a different property. " +
            "Check the water grade, temperature basis, location and approved monitoring plan " +
            "before interpreting either."],
        ["Point of use", "Outlet 4 · Sample collected at 08:15 · Result pending",
          "An outlet sample and a return reading 45 minutes later represent different " +
            "locations and times. A later reading alone cannot settle the earlier outlet " +
            "condition. Compare applicable records for that location and interval."],
        ["Instrument air", "Header · 6.0 bar gauge · Branch · 550 kPa gauge",
          "One bar equals 100 kilopascals. The header reads 600 kPa gauge. If the times and " +
            "references match, the difference is 50 kPa. Compare the branch trend, calibration " +
            "and measurement points before assigning a cause."],
        ["Chilled water", "Supply 7 °C · Return 11 °C · Flow record unavailable",
          "The temperature rise is 4 °C. Heat transfer also depends on mass flow and heat " +
            "capacity. Without flow, the temperatures alone cannot tell you the cooling rate."],
      ],
      takeaway: "A good signal describes the reported measurement status. To judge fitness for " +
        "a use, check the approved criteria and the relevant evidence. All numbers here are " +
        "observations, never operating targets.",
      refs: ["equipment","validation","water"], related: ["index.html?dd=11","Review Chapter " +
        "11 instrument examples"],
      checks: [
        {
          ask: "A different branch reads 570 kPa gauge at the same time as a header reading of " +
            "6.0 bar gauge. What is header pressure minus branch pressure?",
          correct: 1, choices: [
            ["0.3 kPa", "The numerical difference is 0.3 in bar. Convert that difference to kPa."],
            ["30 kPa",
              "6.0 bar is 600 kPa. Subtract 570 kPa to obtain 30 kPa. A difference alone " +
              "cannot identify its cause."],
            ["570 kPa", "That is the branch reading alone. Use both readings in common units."],
          ],
        },
        {
          ask: "Which evidence best addresses the water condition at Outlet 4 at 08:15?",
          correct: 2, choices: [
            ["The instrument air header trend covering Outlet 4’s sampling time",
              "The time matches but the service is different."],
            ["The 09:00 return reading with its instrument calibration certificate",
              "Location and time both differ. Conductivity also covers only one property."],
            ["The linked outlet results, instrument records and criteria for 08:15",
              "These match the site, use and time. Check coverage and any outstanding results " +
              "before drawing a conclusion."],
          ],
        },
      ],
    },
    {
      id: "change", name: "Change control", title: "What else uses this field?",
      lead: "Change control evaluates a proposed modification before implementation and checks " +
        "its effects afterwards. For automation, trace the value from its source through " +
        "displays, alarms, stored history, exports and the decisions people make.",
      example: "Change C52 · Display pressure in kPa instead of bar",
      rows: [
        ["Baseline and intent", "Revision A stores 5.4 bar. Revision B should display 540 kPa.",
          "The proposal intends to change presentation only. Record the approved starting " +
            "version, intended scope and reason. Determine which interfaces store raw values " +
            "and which consume displayed text."],
        ["Impact review", "A second line and an archive report share the same display component.",
          "Identify affected users, records, calculations, alarms, training and validation " +
            "evidence. Check whether historical reports could be relabeled. Obtain the reviews " +
            "and authorization required by the site before deployment."],
        ["Acceptance and recovery", "A test shows 540 kPa on screen but 5.4 kPa on the export.",
          "A changed label with an unchanged number creates a hundredfold discrepancy. Record " +
            "the failed result. Define criteria for stopping, recovery, preserving records and " +
            "verifying the restored state."],
        ["After implementation",
          "The deployment log identifies revision B. A downstream report still needs review.",
          "Match the installed revision to the authorized change. Check representative new and " +
            "historical outputs against defined criteria. Record exceptions and assess whether " +
            "the change achieved its purpose without unintended effects."],
      ],
      takeaway: "A successful installation is one piece of evidence. Follow the number and its " +
        "unit into every affected output, including historical views.",
      refs: ["equipment","gmp","quality","csv"], related: ["pharma.html?case=4","Check which " +
        "revision actually ran"],
      checks: [
        {
          ask: "A designer calls this a text-only change. Which finding most expands the " +
            "impact assessment?",
          correct: 0, choices: [
            ["Another line exports values through the same component",
              "The shared dependency creates a second path for changed numbers or labels to " +
              "reach a record."],
            ["The design specifies a different font size for the display",
              "Font size may warrant a readability check. It tells us little about additional " +
              "users of the value."],
            ["The design also changes the heading on the first report",
              "A title change warrants review, but by itself reveals no other systems using " +
              "the field."],
          ],
        },
        {
          ask: "After a corrected build is installed, which comparison best checks for " +
            "unintended effects?",
          correct: 1, choices: [
            ["Compare the request title with the installer’s completion message",
              "Those documents identify the work. Neither demonstrates the downstream " +
              "behavior."],
            ["Verify units and values on both lines and archived reports",
              "This checks intended conversion and the risk to existing records and shared " +
              "consumers."],
            ["Check only that the new unit label appears on the first screen",
              "A correct label can accompany an incorrectly scaled number."],
          ],
        },
      ],
    },
  ];

  const line = {
    id: "line", name: "Line 3 case", title: "A blank pressure field on Line 3",
    lead: "Use the same records for all seven decisions. Job K63 ran on 16 May. All times are " +
      "UTC. The electronic report is a required record in this fictional closed system. Its " +
      "signature covers only the action named.",
    example: "K63 · Report extract and change history",
    rows: [
      ["07:30 · Change C63",
        "Report v5 installed on Lines 2 and 3. R22 requires a missing pressure to show " +
        "MISSING. The test file covers only valid readings."],
      ["08:15 · Instrument history",
        "Instrument air header 6.0 bar gauge. Line 3 branch last read 540 kPa gauge at 08:09. " +
        "No branch value was recorded at 08:15."],
      ["08:16 · Batch history",
        "K63 on L3 completes Verify Code. Its parent operation Check Print is still running."],
      ["08:20 · Electronic report",
        "K63 v5 shows a blank branch pressure at 08:15. Ana Silva signs “Carton count checked” " +
        "at 08:20 on 16 May 2026."],
      ["09:00 · Initial review",
        "Three of twelve reports using v5 have blank pressure fields. The reason is under " +
        "investigation. The next proposal is to display a dash for missing values."],
    ],
    takeaway: "Keep the missing measurement, the reporting defect and the meaning of the " +
      "signature separate. No release decision is part of this exercise.",
    related: ["pharma.html?case=6","Practice another investigation"],
    checks: [
      {
        topic: "gmp", ask: "A reviewer proposes filling the blank with 540. What preserves an " +
          "accurate history?",
        correct: 2, choices: [
          ["Carry 540 forward because it was the last available branch value",
            "That would present an earlier observation as a fresh measurement."],
          ["Enter zero and add a footnote about the interruption",
            "Zero could be a real pressure reading. It changes the meaning of the record."],
          ["Keep the original gap and document the discrepancy",
            "This separates a missing observation from a recorded measurement and keeps the " +
            "event reconstructable."],
        ],
      },
      {
        topic: "validation", ask: "Which gap in the v5 test evidence directly relates to R22?",
        correct: 0, choices: [
          ["No missing-input test comparing expected and actual output",
            "R22 defines a specific output for a missing input. The valid-only test set leaves " +
            "that condition uncovered."],
          ["No duplicate of the installation log in the test file for Line 3",
            "Duplicating the log cannot demonstrate behavior under the missing-input " +
            "condition."],
          ["No calculated mean for the valid pressures included in testing",
            "An average excludes the very condition that needs testing."],
        ],
      },
      {
        topic: "part11", ask: "Which statement does the signature support?",
        correct: 1, choices: [
          ["Ana Silva verified the pressure history for the packaging job",
            "The stated action covers the carton count only."],
          ["Ana Silva signed for the carton count check on K63",
            "The signature has a specific meaning. A pressure review or broader approval would " +
            "need its own supporting evidence."],
          ["The sequence automatically approved K63 when the count was signed",
            "A human action on a count cannot establish equipment approval or product " +
            "disposition."],
        ],
      },
      {
        topic: "isa88", ask: "At 08:16 which procedural conclusion is supported?",
        correct: 2, choices: [
          ["The unit procedure completed because its code check ended",
            "The parent operation was still running at that time."],
          ["Check Print ended when the Verify Code phase finished",
            "The two levels have separate status evidence. The record shows Check Print still " +
            "running."],
          ["Verify Code finished on L3 while Check Print continued",
            "The batch and unit identify the execution. The recorded completion applies to one " +
            "task."],
        ],
      },
      {
        topic: "capa", ask: "Three reports have blank fields. What does that establish about " +
          "impact?",
        correct: 1, choices: [
          ["All twelve jobs had an air failure because both lines use v5",
            "A blank field does not establish a physical failure. Separate measurement, " +
            "transport and reporting evidence."],
          ["25% show the symptom. Check related records on both lines",
            "Three divided by twelve is 25%. The shared version guides scope. It does not " +
            "establish a common cause or product impact."],
          ["Only K63 warrants review because it was the first example",
            "Two more reports show the symptom. The shared version could also affect other " +
            "records."],
        ],
      },
      {
        topic: "utilities", ask: "What was the pressure difference between header and branch " +
          "at 08:15?",
        correct: 0, choices: [
          ["Unknown from these records",
            "The header converts to 600 kPa, but the branch value is six minutes older. The " +
            "two readings cannot establish a simultaneous difference."],
          ["60 kPa because 600 minus 540 equals 60",
            "The arithmetic is valid for those two numbers. Their timestamps differ."],
          ["600 kPa because a blank equals zero",
            "A missing branch observation supplies no numerical pressure."],
        ],
      },
      {
        topic: "change", ask: "The proposed dash would differ from R22. What needs review " +
          "before accepting that proposal?",
        correct: 2, choices: [
          ["Whether the dash fits in the field on both printed and electronic copies",
            "Readability matters, but the approved requirement still specifies MISSING."],
          ["Whether the original installation log identified v5 on both lines",
            "The log addresses installation. It cannot authorize a new requirement."],
          ["R22, user interpretation, shared outputs, approvals and retesting",
            "Assess the proposed change against the approved baseline. Resolve the conflict " +
            "and verify both lines, including valid zero and missing data."],
        ],
      },
    ],
  };
  return { topics, line, sources };
})();

if (typeof module !== "undefined") module.exports = PharmaStudy;
