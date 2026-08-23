const GameSounds = {

    enabled:
        localStorage.getItem("gameSounds") !== "off",

    sounds: {
        click: new Audio("/sounds/click.mp3"),
        correct: new Audio("/sounds/correct.mp3"),
        wrong: new Audio("/sounds/wrong.mp3"),
        win: new Audio("/sounds/win.mp3"),
        gameover: new Audio("/sounds/gameover.mp3")
    },

    play(name) {

        if (!this.enabled) return;

        const sound = this.sounds[name];

        if (!sound) return;

        sound.currentTime = 0;

        sound.play().catch(() => {});

    },

    toggle() {

        this.enabled = !this.enabled;

        localStorage.setItem(
            "gameSounds",
            this.enabled ? "on" : "off"
        );

        this.updateButton();

        if (this.enabled) {
            this.play("click");
        }

    },

    updateButton() {

        const button =
            document.getElementById("soundButton");

        if (!button) return;

        button.textContent =
            this.enabled
                ? "🔊"
                : "🔇";

    }

};


document.addEventListener("DOMContentLoaded", () => {

    const button =
        document.createElement("button");

    button.id = "soundButton";

    button.onclick = () =>
        GameSounds.toggle();

    document.body.appendChild(button);

    GameSounds.updateButton();

});