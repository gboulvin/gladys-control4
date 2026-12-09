# Control4

Control the lights of your Control4 controller from Gladys, over the local network.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Control4** and click **Install**.
3. Wait for the container to start.

## Configuration

Open the **Configuration** tab and fill in:

- **Controller address**: the local IP address of your Control4 controller (a fixed address is recommended).
- **Control4 email** and **password**: your Control4 account. The Control4 cloud is contacted once to obtain an access token for your controller; lights are then read and controlled directly on your local network.
- **Refresh interval**: how often the controller is read (30 s by default).

Use **Test the connection** to check the settings.

## Usage

Open the Discovery tab: every light of the controller appears as a device (on/off, plus brightness for dimmers). Add them to your dashboards and scenes. Changes made from a wall keypad or the Control4 app are noticed at the next refresh.

## Scenes and dashboards

- **Triggers**: _Light switched on or off_ (filter by light and state) and _Controller connection changed_ (online/offline).
- **Actions**: _Set a light_ (brightness 0-100, 0 turns it off) and _Refresh the lights_.
- **Widget**: _Control4 lights_ shows the connection, the number of lights on, live tiles and a button to turn everything off.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-control4/issues).
