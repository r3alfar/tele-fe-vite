
export default class EcgWaveform {
    constructor(canvas, color, maxValue, step, verticalOffset = 0) {
        this.canvas = canvas;
        this.color = color;
        this.maxValue = maxValue;
        this.step = step;
        this.verticalOffset = verticalOffset;

        this.context = this.canvas.getContext("2d");
        this.context.strokeStyle = this.color;
        this.lineWidth = 25;
        this.lineCap = 'round';

        this.prevPointX = 0;
        this.prevPointY = this.canvas.height / 2;
    }
    clear() {
        this.prevPointX = 0;
        // curPointX = 0;
        this.context.beginPath();
        this.context.fillRect(0, 0, this.canvas.width - 50, this.canvas.height);
        this.context.stroke();
    }
    add(yValue) {
        var curPointX = this.prevPointX + this.step;

        if (curPointX >= (this.canvas.width - 50)) {
            this.prevPointX = 0;
            curPointX = 0;

            this.context.beginPath();
            this.context.fillRect(0, 0, 5, this.canvas.height);
            this.context.stroke();
        }
        else {
            var curPointY = this.canvas.height - (yValue * this.canvas.height / this.maxValue + this.verticalOffset);
            curPointY = curPointY * 0.98;
            this.context.lineWidth = 2;
            this.context.beginPath();

            this.context.fillRect(curPointX, 0, 5, this.canvas.height);

            this.context.moveTo(this.prevPointX, this.prevPointY);
            this.context.lineTo(curPointX, curPointY);

            this.context.stroke();
        }

        this.prevPointX = curPointX;
        this.prevPointY = curPointY;
    }

    add2(yValue) {
        var curPointX = this.prevPointX + this.step;

        if (curPointX >= (this.canvas.width - 50)) {
            return;
        }
        else {
            var curPointY = this.canvas.height - (yValue * this.canvas.height / this.maxValue + this.verticalOffset);
            curPointY = curPointY * 0.98;
            this.context.lineWidth = 2;
            this.context.beginPath();

            this.context.fillRect(curPointX, 0, 5, this.canvas.height);

            this.context.moveTo(this.prevPointX, this.prevPointY);
            this.context.lineTo(curPointX, curPointY);

            this.context.stroke();
        }

        this.prevPointX = curPointX;
        this.prevPointY = curPointY;
    }

    addArray(arr) {
        while (arr.length > 0) {
            this.add(arr.shift());
        }
    }

    addArray2(arr) {
        while (arr.length > 0) {
            this.add2(arr.shift());
        }
    }

    setMaxValue(newValueObj) {
        // GAIN VALUE

        if (newValueObj.value === '1.25') {
            this.maxValue = 15200;
        } else if (newValueObj.value === '2.5') {
            this.maxValue = 7600;
        } else if (newValueObj.value === '5') {
            this.maxValue = 3800;
        } else if (newValueObj.value === '10') {
            this.maxValue = 1900;
        } else if (newValueObj.value === '20') {
            this.maxValue = 950;
        }
    }

    setStep(newValueObj) {
        if (newValueObj.value === '25') {
            this.step = 0.6;
        } else if (newValueObj.value === '50') {
            this.step = 1.2;
        }
    }

    setVerticalOffset(newValue) {
        this.verticalOffset = newValue;
    }
}