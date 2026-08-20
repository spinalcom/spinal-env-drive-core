/*
 * Copyright 2026 SpinalCom - www.spinalcom.com
 * 
 * This file is part of SpinalCore.
 * 
 * Please read all of the following terms and conditions
 * of the Free Software license Agreement ("Agreement")
 * carefully.
 * 
 * This Agreement is a legally binding contract between
 * the Licensee (as defined below) and SpinalCom that
 * sets forth the terms and conditions that govern your
 * use of the Program. By installing and/or using the
 * Program, you agree to abide by all the terms and
 * conditions stated or referenced herein.
 * 
 * If you do not agree to abide by these terms and
 * conditions, do not demonstrate your acceptance and do
 * not install or use the Program.
 * You should have received a copy of the license along
 * with this file. If not, see
 * <http://resources.spinalcom.com/licenses.pdf>.
 */

require("spinal-core-connectorjs");

/**
 * interface on an app
 */
class SpinalDrive_App {
  /**
   * Creates an instance of SpinalDrive_App.
   * @param {string} [name]
   * @param {string} [label]
   * @param {number} [id]
   * @param {string} [icon]
   * @param {string} [description]
   * @memberof SpinalDrive_App
   */
  constructor(name = "", label = "", id = 0, icon = "", description = "") {
    this.name = name;
    this.label = label;
    this.id = id;
    this.icon = icon;
    this.description = description;
    this.order_priority = 0;
  }
  /**
   * Handler to the callback on click.
   * Method to be Overridden in child
   *
   * @param {any} params
   * @memberof SpinalDrive_App
   */
  action() { }

  log(model, username, actiontype) {
    let datestr = Date.now();
    let tab = {
      date: datestr,
      name: username,
      action: actiontype
    };
    SpinalDrive_App._log(model, tab);
  }

  /**
   * Method called onclick will call this.action inside
   *
   * @param {any} params
   * @memberof SpinalDrive_App
   */
  launch_action(params) {
    if (params.file) {
      let authService = params.scope.injector.get("authService");
      let username = authService.get_user().username;
      var actiontype = params.item.name;
      this.log(
        window.FileSystem._objects[params.file._server_id],
        username,
        actiontype
      );
    }
    this.action(params);
  }

  /**
   * method to know if the app is needed to be shown.
   * @param {Object} d object representing selection
   * @returns {boolean} return true if need to be shown;
   * @memberof SpinalDrive_App
   */
  is_shown() {
    return true;
  }
}

SpinalDrive_App.ptrRdy_defer = (ptr, promise, isnew = false) => {
  if (!ptr.data.value || window.FileSystem._tmp_objects[ptr.data.value]) {
    setTimeout(() => {
      SpinalDrive_App.ptrRdy_defer(ptr, promise, true);
    }, 200);
    return;
  }
  if (window.FileSystem._objects[ptr.data.value]) {
    promise({
      model: window.FileSystem._objects[ptr.data.value],
      firstTime: isnew
    });
  } else {
    ptr.load(m => {
      promise({
        model: m,
        firstTime: true
      });
    });
  }
};

SpinalDrive_App.waitPtrRdy = ptr => {
  return new Promise(resolve => {
    SpinalDrive_App.ptrRdy_defer(ptr, resolve);
  });
};

SpinalDrive_App._getOrCreate_log = file => {
  return new Promise((resolve, reject) => {
    if (file && file._info) {
      if (!file._info.log) {
        let logs = new window.Lst();
        file._info.add_attr({
          log: new window.Ptr(logs)
        });
        resolve(logs);
      } else {
        SpinalDrive_App.waitPtrRdy(file._info.log).then(res => {
          let logs = res.model;
          if (logs) {
            resolve(logs);
          } else {
            reject();
          }
        });
      }
    }
  });
};

SpinalDrive_App._log = (file, tab) => {
  SpinalDrive_App._getOrCreate_log(file).then(
    logsModels => {
      SpinalDrive_App._pushLog(logsModels, tab);
    },
    () => {
      console.error(
        "error SpinalDrive_App._getOrCreate_log : model is not a File or doesn't have _info"
      );
    }
  );
};

SpinalDrive_App._pushLog = (logsModel, tab) => {
  // remove old records from logsModel > 2 years
  let twoYearsAgo = new Date();
  twoYearsAgo.setFullYear(twoYearsAgo.getFullYear() - 2);
  let twoYearsAgoTimestamp = twoYearsAgo.getTime();


  const logToRemove = [];
  for (let i = logsModel.length - 1; i >= 0; i--) {
    if (logsModel[i].date.get() < twoYearsAgoTimestamp) {
      logToRemove.push(logsModel[i]);
    }
  }
  for (let i = 0; i < logToRemove.length; i++) {
    const index = logsModel.indexOf(logToRemove[i]);
    if (index > -1) {
      logsModel.splice(index, 1);
    }
  }

  logsModel.push(tab);
};

module.exports = SpinalDrive_App;
