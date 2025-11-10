/* -*- js-indent-level: 8 -*- */
/*
 * L.Control.CornerHeader
*/
var __extends = (this && this.__extends) || (function () {
    var extendStatics = function (d, b) {
        extendStatics = Object.setPrototypeOf ||
            ({ __proto__: [] } instanceof Array && function (d, b) { d.__proto__ = b; }) ||
            function (d, b) { for (var p in b) if (Object.prototype.hasOwnProperty.call(b, p)) d[p] = b[p]; };
        return extendStatics(d, b);
    };
    return function (d, b) {
        if (typeof b !== "function" && b !== null)
            throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() { this.constructor = d; }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
    };
})();
/*
    Calc only.
*/
/* global $ app */
var cool;
(function (cool) {
    var CornerHeader = /** @class */ (function (_super) {
        __extends(CornerHeader, _super);
        function CornerHeader() {
            return _super.call(this, {
                name: L.CSections.CornerHeader.name,
                anchor: [[L.CSections.ColumnGroup.name, 'bottom', 'top'], [L.CSections.RowGroup.name, 'right', 'left']],
                position: [0, 0],
                size: [48 * app.dpiScale, 19 * app.dpiScale],
                expand: '',
                processingOrder: L.CSections.CornerHeader.processingOrder,
                drawingOrder: L.CSections.CornerHeader.drawingOrder,
                zIndex: L.CSections.CornerHeader.zIndex,
                interactable: true,
                sectionProperties: {
                    cursor: 'pointer'
                },
            }) || this;
        }
        CornerHeader.prototype.onInitialize = function () {
            this._map = L.Map.THIS;
            var baseElem = document.getElementsByTagName('body')[0];
            var elem = L.DomUtil.create('div', 'spreadsheet-header-row', baseElem);
            this._textColor = L.DomUtil.getStyle(elem, 'color');
            this.backgroundColor = L.DomUtil.getStyle(elem, 'background-color'); // This is a section property.
            this.borderColor = L.DomUtil.getStyle(elem, 'border-top-color'); // This is a section property.
            L.DomUtil.remove(elem);
        };
        CornerHeader.prototype.onClick = function () {
            this._map.wholeRowSelected = true;
            this._map.wholeColumnSelected = true;
            this._map.sendUnoCommand('.uno:SelectAll');
            // Row and column selections trigger updatecursor: message
            // and eventually _updateCursorAndOverlay function is triggered and focus will be at the map
            // thus the keyboard shortcuts like delete will work again.
            // selecting whole page does not trigger that and the focus will be lost.
            var docLayer = this._map._docLayer;
            if (docLayer)
                docLayer._updateCursorAndOverlay();
        };
        CornerHeader.prototype.onMouseEnter = function () {
            this.containerObject.getCanvasStyle().cursor = this.sectionProperties.cursor;
            $.contextMenu('destroy', '#document-canvas');
        };
        CornerHeader.prototype.onMouseLeave = function () {
            this.containerObject.getCanvasStyle().cursor = 'default';
        };
        return CornerHeader;
    }(CanvasSectionObject));
    cool.CornerHeader = CornerHeader;
})(cool || (cool = {}));
L.Control.CornerHeader = cool.CornerHeader;
L.control.cornerHeader = function () {
    return new L.Control.CornerHeader();
};
