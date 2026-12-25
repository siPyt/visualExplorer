// All people, lot IDs, timestamps, thresholds and local record conventions are invented.
// These exercises have no access to actual records or production systems.
(function (root) {
  "use strict";
  const cases = [
    {
      lot:"PK-041", title:"The missing labels", area:"Line 2 · Label room",
      brief:"The packer shows COMPLETE. The packaging record says all issued labels are accounted for. Compare the issued total with the three separate categories.",
      rule:"For this exercise every issued label belongs in exactly one bucket. Applied, returned and documented destruction are separate counts. The training record expects zero unexplained labels.",
      log:[["06:40","Issue register","5,200 issued to PK-041"],["10:12","Packer count","4,800 applied"],["10:19","Return record","350 returned"],["10:23","Destruction log","42 destroyed"]],
      question:"How many issued labels remain unexplained?",
      numeric:8,
      explain:"5,200 − 4,800 − 350 − 42 = 8 labels. The packer count alone cannot close the balance.",
      evidence:"The independent line count confirms 4,800 applied. No additional signed category entry is available in this packet.",
      decision:["The equipment completed, so the label balance is closed.","The record has an unexplained gap of eight. Request reconciliation and investigation through the approved review process.","Eight labels were definitely used on another lot."],
      key:1,
      rationale:"The arithmetic identifies a discrepancy. It does not explain the cause or establish where any physical labels went.",
      handover:"PK-041 has eight labels unaccounted for across the issue, application, return and destruction records. The counter agrees with application. I would flag the gap for documented evaluation and review any potentially related records.",
      checks:["Quantified the gap and named the records","Separated the discrepancy from its cause","Requested documented review of scope and evidence"],
      follow:"What would change if an authenticated record showed eight additional destroyed labels for this lot?",
      answer:"The arithmetic would balance. Verify the entry, lot linkage and timing before treating the discrepancy as explained.",
      refs:["211.125","211.192"], caveat:"The zero-gap rule belongs to this example. Section 211.125(c) includes conditions and an exception. Check applicability and established procedures."
    },
    {
      lot:"PK-042", title:"Two different final counts", area:"Line 2 · Electronic batch record",
      brief:"The operations summary shows 4,982 cartons. A later export for the same batch shows 5,002. Both carry the same report title.",
      rule:"The simulated system retains the original entry, change history and linked correction evidence. All clocks in this report use the same local time.",
      log:[["11:00","Machine counter","4,982 at end of run"],["11:04","Record v1","4,982 entered"],["11:19","Record v2","5,002 displayed"],["11:23","Summary","5,002 exported"]],
      question:"Which record best explains how the count changed?",
      options:["The audit trail for this field and its linked source evidence","The total number of alarm acknowledgments","A screenshot of the latest report alone"],pick:0,
      explain:"A later display gives a value. Field history can show what changed, when, by whom and which evidence supports it.",
      evidence:"The field audit shows 4,982 changed to 5,002 by J. Lee at 11:19. The note says “manual count adjustment.” Its supporting count sheet is absent from the packet.",
      decision:["The change proves deliberate data falsification.","The timestamp alone validates the new count.","The change is attributable. The additional 20 cartons still need supporting evidence."],key:2,
      rationale:"An audit event explains the edit. The packet provides no independent basis for the added quantity. An unresolved question about evidence does not establish intent.",
      handover:"PK-042 changed by 20 cartons at 11:19. The original entry and editor are visible. The count sheet supporting the change is missing from this packet. I would retain both versions and request the source record for review.",
      checks:["Named the old value, new value and time","Distinguished attribution from justification","Requested the underlying count evidence without alleging intent"],
      follow:"Why would two PDFs alone leave a gap in your explanation?",
      answer:"The reports can show a difference without capturing the field-level history or the source supporting the change.",
      refs:["11.10","211.192"]
    },
    {
      lot:"PK-043", title:"Complete, signed, or approved?", area:"Line 3 · Batch history",
      brief:"A supervisor sees a green COMPLETE banner and a signature icon. They ask whether the supplied record shows quality approval.",
      rule:"This fictional workflow separates successful sequence completion, operator attestation and quality review. Your task is to classify the evidence only.",
      log:[["13:51","Sequence","PACK ended normally"],["13:52","Equipment module","Returned to IDLE"],["13:55","Batch history","COMPLETE"],["13:59","Electronic record","Signature icon visible"]],
      question:"Which details would tell you what the signature means?",
      options:["The last equipment mode and completion bit","The count of alarms during the run","Signer, time, signature meaning and the exact record version it covers"],pick:2,
      explain:"Equipment state answers a sequence question. Review the signed record to determine the scope of the attestation.",
      evidence:"N. Patel signed PK-043 v3 at 13:59 for “Packaging performed.” The separate quality-review field for v3 reads PENDING.",
      decision:["The visible signature attests to execution. The supplied quality-review field remains pending.","Any signature on the lot is equivalent to quality approval.","Returning to IDLE proves that quality review occurred."],key:0,
      rationale:"The event, signer and attestation describe different facts. Nothing supplied establishes completed quality review.",
      handover:"PK-043 ended normally. N. Patel signed execution on version 3 at 13:59. The quality-review field on that version is pending. I would route the record through the designated quality workflow.",
      checks:["Separated sequence completion from record review","Named the version and signature meaning","Reported pending status and the review owner"],
      follow:"Would a signature on v2 automatically answer a question about v3?",
      answer:"Examine the actual linkage, change history and review scope for v3. An icon beside a lot number alone cannot establish that linkage.",
      refs:["11.50","11.70","211.192"]
    },
    {
      lot:"PK-044", title:"Which revision ran?", area:"Line 3 · Recipe history",
      brief:"The live configuration display shows packaging recipe R08. The electronic batch cover sheet names R07. Someone calls the batch a recipe mismatch.",
      rule:"For this exercise each batch stores an execution snapshot at creation. The associated effective master is identified in the document register. The current display shows today’s configuration.",
      log:[["08:10","Batch created","PK-044"],["08:14","Run started","PACK"],["09:02","Run ended","COMPLETE"],["12:00","Live display","Recipe R08"]],
      question:"Which comparison can establish what ran and what was expected?",
      options:["The live recipe and the operator’s memory","The lot-linked execution snapshot, change history and effective master for the run","Only the newest revision in the register"],pick:1,
      explain:"Compare the time-bound execution record with its applicable master. A current configuration view answers a different question.",
      evidence:"The PK-044 snapshot identifies R07 with no recorded in-run revision change. The register shows R07 effective through 09:59 and R08 effective at 10:00 on the same day.",
      decision:["R08 must have run because it is visible now.","The supplied snapshot and timing agree with R07. The live display alone does not establish a mismatch.","All checks on the batch are complete."],key:1,
      rationale:"The apparent conflict is explained by timing in this example. This narrow comparison cannot answer unrelated quality questions.",
      handover:"PK-044 ran from 08:14 to 09:02 against the R07 snapshot. R08 became effective at 10:00. I would cite the snapshot and register to explain the display difference and keep the remaining review separate.",
      checks:["Named the snapshot and effective revision","Compared start, finish and effective times","Limited the conclusion to this revision question"],
      follow:"What if a change event referenced the active batch at 08:40?",
      answer:"Review its scope, actual values, authorizations and affected execution interval. The initial snapshot alone would be incomplete evidence.",
      refs:["211.188","211.192"]
    },
    {
      lot:"PK-045", title:"The timestamp trap", area:"Line 4 · Area inspection",
      brief:"A report lists an inspection signature at 15:04 and a start event at 15:02. The summary omits time zones. Decide what can be established about event order.",
      rule:"This training case expects an area inspection before the start event. Compare recorded event time, signature time and display time separately. All records refer to the same date.",
      log:[["15:02","Event list","Sequence start"],["15:04","Signed form","Signature rendered"],["15:06","Report service","Combined summary built"]],
      question:"Which evidence can settle the event order?",
      options:["The original inspection event, signature metadata, clock offsets and start-event timestamp","The sort order of the summary alone","The most recent line status"],pick:0,
      explain:"A report can combine timestamps with different meanings and offsets. Compare original records on a common time base.",
      evidence:"Original inspection event 09:58 UTC−05:00. Signature 10:04 UTC−05:00. Sequence start 15:02 UTC. The clocks are synchronized in this exercise.",
      decision:["The inspection definitely happened after the start.","The signature preceded the start by four minutes.","The recorded inspection preceded start by four minutes. The signature followed start by two minutes."],key:2,
      rationale:"Inspection was recorded at 14:58 UTC. Start was at 15:02 and signature at 15:04. Whether the attestation timing meets a procedure requires that procedure.",
      handover:"For PK-045 I normalized the original times to UTC. Inspection is at 14:58, start at 15:02 and signature at 15:04. The event came first. I would check the separate signature-timing expectation with the record owner.",
      checks:["Normalized the time base","Separated occurrence from attestation","Left procedural acceptability to the applicable requirement"],
      follow:"What would an unknown clock offset change?",
      answer:"The reported ordering could be uncertain. Request clock-reference evidence and preserve the original timestamps.",
      refs:["211.188","11.50","11.10"]
    },
    {
      lot:"PK-046", title:"One discrepancy, several lots", area:"Line 4 · Exception review",
      brief:"A reviewer identifies an unexplained difference between a printed label identifier and the one recorded for PK-046. The same printer was used across multiple lots.",
      rule:"The review exercise asks for a defensible investigation scope. A shared equipment ID alone does not establish that a particular lot was affected.",
      log:[["07:10","PK-045","Printer P4 · job J81"],["09:15","PK-046","Printer P4 · job J82"],["11:10","PK-047","Printer P4 · job J83"],["12:05","Review","PK-046 discrepancy"]],
      question:"Which evidence would help define the potential scope?",
      options:["Only the latest printer configuration","Time-stamped job history, approved identifiers, retained examples and lot linkages across the interval","The final status of PK-046 alone"],pick:1,
      explain:"Trace the shared resource through its time window and compare expected and observed identifiers for associated lots.",
      evidence:"The mapping history shows a shared configuration interval covering J82 and J83. J81 used the previous mapping. The retained example for J83 has yet to be compared.",
      decision:["Include J83 and other potentially associated records in the review. The effect on PK-047 remains unresolved.","Declare every lot that used P4 affected.","Close the question at PK-046 because that is where it was first observed."],key:0,
      rationale:"The shared interval gives a reason to examine PK-047. Evidence about the actual output is still needed. Broader associations may also warrant review.",
      handover:"PK-046 has an unexplained identifier difference. J82 and J83 share a mapping interval. I would request review of PK-047 and any other potentially associated records, including the retained label evidence. The extent remains open.",
      checks:["Named the initial discrepancy","Justified a possible link using the job interval","Separated possible scope from confirmed impact"],
      follow:"Why mention J81 in the investigation record?",
      answer:"It helps document the basis for the proposed time boundary. Additional evidence could change that boundary.",
      refs:["211.188","211.192"]
    }
  ];
  if (typeof module === "object" && module.exports) module.exports = cases;
  else root.PharmaCases = cases;
})(globalThis);
