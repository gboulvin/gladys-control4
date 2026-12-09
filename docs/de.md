# Control4

Steuern Sie die Lichter Ihres Control4-Controllers aus Gladys, lokal im Heimnetz.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Control4** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist.

## Konfiguration

Öffnen Sie den Tab **Konfiguration** und tragen Sie ein:

- **Controller-Adresse**: die lokale IP-Adresse Ihres Control4-Controllers (feste Adresse empfohlen).
- **Control4-E-Mail** und **Passwort**: Ihr Control4-Konto. Die Control4-Cloud wird nur einmal kontaktiert, um ein Zugriffstoken für Ihren Controller zu erhalten; die Lichter werden danach direkt im lokalen Netzwerk gelesen und gesteuert.
- **Aktualisierungsintervall**: wie oft der Controller gelesen wird (standardmäßig 30 s).

Mit **Verbindung testen** prüfen Sie die Einstellungen.

## Verwendung

Öffnen Sie den Tab Erkennung: Jedes Licht des Controllers erscheint als Gerät (Ein/Aus, bei Dimmern zusätzlich Helligkeit). Fügen Sie sie Dashboards und Szenen hinzu. Änderungen am Wandtaster oder in der Control4-App werden bei der nächsten Aktualisierung erkannt.

## Szenen und Dashboards

- **Auslöser**: _Licht ein- oder ausgeschaltet_ (Filter nach Licht und Zustand) und _Controller-Verbindung geändert_ (online/offline).
- **Aktionen**: _Licht einstellen_ (Helligkeit 0-100, 0 schaltet aus) und _Lichter aktualisieren_.
- **Widget**: _Control4-Lichter_ zeigt die Verbindung, die Zahl der eingeschalteten Lichter, Live-Kacheln und eine Taste zum Ausschalten aller Lichter.

## Hilfe

Fragen oder Probleme? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-control4/issues).
