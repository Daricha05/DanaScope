"use client";

import { BUDGETS, CURRENCIES } from "@/lib/brief/options";
import { useBriefData } from "../BriefStoreProvider";
import {
  CheckboxField,
  ChoiceField,
  Reveal,
  TextAreaField,
  TextField,
  YesNoField,
} from "../fields";
import { Row } from "./Row";

/** Étape 12 — Budget, calendrier et validation. */

function Budget() {
  // Les tranches suivent la devise ; normalize() vide la tranche si elle n'existe plus.
  const currency = useBriefData((d) => d.budget.currency);
  return (
    <>
      <ChoiceField path="budget.currency" label="Devise" options={CURRENCIES} />
      <ChoiceField
        path="budget.range"
        label="Quel est votre budget estimatif ?"
        options={BUDGETS[currency] ?? BUDGETS.MGA}
        optional
      />
      <TextField
        path="budget.note"
        label="Remarque sur le budget"
        placeholder="Ex. Paiement possible en deux fois"
        optional
      />
    </>
  );
}

function Timeline() {
  return (
    <>
      <Row>
        <TextField
          path="timeline.launch_date"
          label="Quelle est votre date de lancement souhaitée ?"
          type="date"
          optional
        />
        <YesNoField
          path="timeline.has_deadline"
          label="Avez-vous une date limite particulière ?"
          optional
        />
      </Row>
      <Reveal path="timeline.deadline">
        <Row>
          <TextField path="timeline.deadline" label="Date limite" type="date" />
          <TextField
            path="timeline.deadline_reason"
            label="Pour quelle raison ?"
            placeholder="Ex. Salon, ouverture"
            optional
          />
        </Row>
      </Reveal>
      <TextAreaField
        path="timeline.additional_info"
        label="Avez-vous des informations complémentaires à nous communiquer ?"
        rows={4}
        optional
      />
    </>
  );
}

function ProjectContact() {
  return (
    <>
      <Row>
        <TextField path="project_contact.full_name" label="Nom et prénom" autoComplete="name" />
        <TextField
          path="project_contact.role"
          label="Fonction"
          autoComplete="organization-title"
          optional
        />
      </Row>
      <Row>
        <TextField
          path="project_contact.email"
          label="Email"
          type="email"
          inputMode="email"
          autoComplete="email"
        />
        <TextField
          path="project_contact.phone"
          label="Téléphone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
        />
      </Row>
      <CheckboxField
        path="project_contact.confirmed"
        required
        label="Je confirme que les informations communiquées sont exactes et peuvent être utilisées pour préparer mon projet de création de site web."
      />
    </>
  );
}

export const budgetGroups = [Budget, Timeline, ProjectContact];
